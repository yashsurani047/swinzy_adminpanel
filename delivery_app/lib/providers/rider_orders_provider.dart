import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import '../config/api_config.dart';
import '../services/connectivity_service.dart';
import '../services/location_service.dart';
import '../services/orders_api.dart';
import '../services/session_service.dart';

class RiderOrdersState {
  final List<Map<String, dynamic>> activeOrders;
  final List<Map<String, dynamic>> deliveredOrders;
  final Position? currentPosition;
  final bool isLoading;
  final bool isOnline;
  final bool isConnected;
  final String? errorMessage;
  final String? connectivityMessage;

  const RiderOrdersState({
    this.activeOrders = const [],
    this.deliveredOrders = const [],
    this.currentPosition,
    this.isLoading = false,
    this.isOnline = true,
    this.isConnected = true,
    this.errorMessage,
    this.connectivityMessage,
  });

  RiderOrdersState copyWith({
    List<Map<String, dynamic>>? activeOrders,
    List<Map<String, dynamic>>? deliveredOrders,
    Position? currentPosition,
    bool? isLoading,
    bool? isOnline,
    bool? isConnected,
    String? errorMessage,
    String? connectivityMessage,
  }) {
    return RiderOrdersState(
      activeOrders: activeOrders ?? this.activeOrders,
      deliveredOrders: deliveredOrders ?? this.deliveredOrders,
      currentPosition: currentPosition ?? this.currentPosition,
      isLoading: isLoading ?? this.isLoading,
      isOnline: isOnline ?? this.isOnline,
      isConnected: isConnected ?? this.isConnected,
      errorMessage: errorMessage,
      connectivityMessage: connectivityMessage,
    );
  }
}

class RiderOrdersNotifier extends Notifier<RiderOrdersState> {
  Timer? _pollingTimer;
  WebSocketChannel? _wsChannel;
  bool _isWsConnecting = false;
  bool _mounted = true;
  ConnectivityService? _connectivityService;

  @override
  RiderOrdersState build() {
    _init();
    ref.onDispose(() {
      _mounted = false;
      _pollingTimer?.cancel();
      _closeWebSocket();
      _connectivityService?.dispose();
    });
    return const RiderOrdersState();
  }

  bool get mounted => _mounted;

  Future<void> _init() async {
    _connectivityService = ConnectivityService();

    _connectivityService!.initialize(
      onConnectivityChanged: _handleConnectivityChange,
      onAutoOffTriggered: _handleAutoOff,
      onShowAlert: _showConnectivityAlert,
    );

    final online = await SessionService.isOnline();
    final connected = await _connectivityService!.checkConnectivityNow();
    if (!mounted) return;
    state = state.copyWith(isOnline: online, isConnected: connected);
    await refreshLocation();
    await fetchOrders();
    if (!mounted) return;
    unawaited(_connectWebSocket());

    _pollingTimer?.cancel();
    _pollingTimer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (state.isOnline && state.isConnected) {
        fetchOrders(silent: true);
      }
    });
  }

  void _handleConnectivityChange(bool connected) {
    if (!mounted) return;
    state = state.copyWith(
      isConnected: connected,
      connectivityMessage: connected
          ? null
          : 'Internet lost. Waiting to reconnect...',
    );

    if (connected && state.isOnline) {
      _resetReconnectAttempts();
      unawaited(_connectWebSocket());
    } else {
      _closeWebSocket();
    }
  }

  void _handleAutoOff() {
    if (!mounted) return;
    if (state.isOnline) {
      toggleOnline(false);
      state = state.copyWith(
        isOnline: false,
        connectivityMessage: 'No internet for 10s. Duty paused automatically.',
      );
    }
  }

  void _showConnectivityAlert(String message) {
    if (!mounted) return;
    state = state.copyWith(connectivityMessage: message);
    Future.delayed(const Duration(seconds: 5), () {
      if (mounted && state.connectivityMessage == message) {
        state = state.copyWith(connectivityMessage: null);
      }
    });
  }

  /// Closes the current socket (if any) without triggering a reconnect.
  void _closeWebSocket() {
    _reconnectTimer?.cancel();
    final ch = _wsChannel;
    _wsChannel = null;
    if (ch != null) unawaited(ch.sink.close());
  }

  Future<void> _connectWebSocket() async {
    if (_isWsConnecting || _wsChannel != null) return;
    _isWsConnecting = true;

    try {
      final userId = await SessionService.getUserId();
      final token = await SessionService.getToken();
      // Re-check after the awaits: the rider may have gone offline / logged
      // out meanwhile, or another call may already have connected.
      if (!mounted ||
          !state.isOnline ||
          !state.isConnected ||
          _wsChannel != null ||
          userId == null ||
          token == null ||
          token.isEmpty) {
        return;
      }

      final wsUrl = Uri.parse(
        '${ApiConfig.baseWsUrl}/orders/kitchen/$userId/',
      ).replace(queryParameters: {'token': token});
      final ch = WebSocketChannel.connect(wsUrl);
      _wsChannel = ch;

      // Ignore events from a socket that has since been replaced/closed, so a
      // stale onDone can't null out (or duplicate) the live connection.
      void onClosed() {
        if (!identical(_wsChannel, ch)) return;
        _wsChannel = null;
        _scheduleReconnect();
      }

      unawaited(ch.ready.catchError((Object e) {
        debugPrint('WebSocket ready error: $e');
      }));
      ch.stream.listen(
        (message) {
          if (!identical(_wsChannel, ch)) return;
          try {
            final data = json.decode(message);
            if (data['status'] == 'success' ||
                data['type'] == 'orders_update' ||
                data['type'] == 'order_message' ||
                data['message'] == 'status_updated') {
              fetchOrders(silent: true);
              _resetReconnectAttempts();
            }
          } catch (e) {
            debugPrint('WebSocket message parse error: $e');
          }
        },
        onError: (Object error) {
          debugPrint('WebSocket error: $error');
          onClosed();
        },
        onDone: () {
          debugPrint('WebSocket connection closed');
          onClosed();
        },
        cancelOnError: true,
      );
    } catch (e) {
      debugPrint('WebSocket connection error: $e');
      _wsChannel = null;
      _scheduleReconnect();
    } finally {
      _isWsConnecting = false;
    }
  }

  Timer? _reconnectTimer;
  int _reconnectAttempts = 0;
  static const int _maxReconnectAttempts = 10;
  static const Duration _baseReconnectDelay = Duration(seconds: 2);

  void _scheduleReconnect() {
    _reconnectTimer?.cancel();
    if (!mounted || !state.isOnline || !state.isConnected) return;
    if (_reconnectAttempts >= _maxReconnectAttempts) {
      debugPrint('Max WebSocket reconnect attempts reached');
      return;
    }

    final delay = _baseReconnectDelay * pow(2, _reconnectAttempts);
    final jitter = Duration(milliseconds: Random().nextInt(1000));
    final totalDelay = delay + jitter;

    _reconnectAttempts++;
    debugPrint(
      'Scheduling WebSocket reconnect in ${totalDelay.inSeconds}s (attempt $_reconnectAttempts)',
    );

    _reconnectTimer = Timer(totalDelay, () {
      if (mounted && state.isOnline && state.isConnected) {
        unawaited(_connectWebSocket());
      }
    });
  }

  void _resetReconnectAttempts() {
    _reconnectAttempts = 0;
  }

  Future<void> refreshLocation() async {
    final pos = await LocationService.getCurrentLocation();
    if (pos != null) {
      state = state.copyWith(currentPosition: pos);
      _sortActiveOrders();
    }
  }

  Future<void> toggleOnline(bool online) async {
    await SessionService.setOnline(online);
    state = state.copyWith(isOnline: online);

    if (online && state.isConnected) {
      _resetReconnectAttempts();
      unawaited(_connectWebSocket());
    } else {
      _closeWebSocket();
    }
  }

  Future<void> fetchOrders({bool silent = false}) async {
    if (!silent) {
      state = state.copyWith(isLoading: true, errorMessage: null);
    }
    try {
      final allOrders = await OrdersApi.fetchActiveDeliveryOrders();
      if (!mounted) return;
      final active = <Map<String, dynamic>>[];
      final delivered = <Map<String, dynamic>>[];

      for (final o in allOrders) {
        final bool isPaused =
            o['is_paused'] == true ||
            (o['order_status'] ?? '').toString().toLowerCase() == 'paused' ||
            (o['status'] ?? '').toString().toLowerCase() == 'paused';
        if (isPaused) {
          // 🚫 Customer is on vacation / paused: NEVER show to riders for delivery
          continue;
        }

        final rawStatus =
            (o['order_status'] ??
                    o['status'] ??
                    o['delivery_status'] ??
                    o['current_status'] ??
                    '')
                .toString()
                .toLowerCase()
                .trim();
        final normalizedStatus = rawStatus
            .replaceAll(' ', '_')
            .replaceAll('-', '_');

        if (normalizedStatus == 'delivered' ||
            normalizedStatus == 'completed') {
          delivered.add(o);
        } else if (normalizedStatus == 'out_for_delivery' ||
            normalizedStatus.contains('out_for_delivery') ||
            normalizedStatus.contains('out_of_delivery') ||
            normalizedStatus == 'on_the_way' ||
            normalizedStatus == 'dispatched' ||
            normalizedStatus == 'delivering' ||
            normalizedStatus == 'in_transit' ||
            normalizedStatus == 'ready_for_pickup' ||
            normalizedStatus == 'preparing' ||
            normalizedStatus == 'cooking' ||
            normalizedStatus == 'accepted' ||
            normalizedStatus == 'confirmed') {
          active.add(o);
        }
      }

      state = state.copyWith(
        activeOrders: active,
        deliveredOrders: delivered,
        isLoading: false,
      );

      _sortActiveOrders();
    } catch (e) {
      if (!silent) {
        state = state.copyWith(isLoading: false, errorMessage: e.toString());
      }
    }
  }

  void _sortActiveOrders() {
    if (state.currentPosition == null || state.activeOrders.isEmpty) return;

    final sorted = List<Map<String, dynamic>>.from(state.activeOrders);
    sorted.sort((a, b) {
      final distA = _getOrderDistance(a, state.currentPosition!);
      final distB = _getOrderDistance(b, state.currentPosition!);
      return distA.compareTo(distB);
    });

    state = state.copyWith(activeOrders: sorted);
  }

  double _getOrderDistance(Map<String, dynamic> order, Position pos) {
    final dynamic addr = order['delivery_address'] ?? order['address'];
    double? lat;
    double? lng;

    if (addr is Map) {
      lat = double.tryParse(addr['latitude']?.toString() ?? '');
      lng = double.tryParse(addr['longitude']?.toString() ?? '');
    }

    lat ??= double.tryParse(order['latitude']?.toString() ?? '');
    lng ??= double.tryParse(order['longitude']?.toString() ?? '');

    if (lat != null && lng != null && lat != 0.0 && lng != 0.0) {
      return LocationService.calculateDistanceKm(
        lat1: pos.latitude,
        lon1: pos.longitude,
        lat2: lat,
        lon2: lng,
      );
    }
    return 99999.0;
  }

  Future<Map<String, dynamic>> startDuty() async {
    final userId = await SessionService.getUserId();
    final res = await OrdersApi.startDailyDuty(vendorId: userId);
    await toggleOnline(true);
    await fetchOrders();
    return res;
  }

  Future<void> markOrderDelivered(dynamic orderId) async {
    if (orderId == null) return;
    final sOrderId = orderId.toString().trim();

    final active = List<Map<String, dynamic>>.from(state.activeOrders);
    final delivered = List<Map<String, dynamic>>.from(state.deliveredOrders);

    final idx = active.indexWhere((o) {
      final idStr = (o['id'] ?? o['order_id'])?.toString().trim();
      return idStr == sOrderId;
    });

    if (idx != -1) {
      final order = Map<String, dynamic>.from(active.removeAt(idx));
      order['order_status'] = 'delivered';
      order['status'] = 'delivered';
      order['delivery_status'] = 'delivered';
      delivered.insert(0, order);

      // Instant optimistic UI update
      state = state.copyWith(activeOrders: active, deliveredOrders: delivered);
    }

    try {
      await OrdersApi.updateOrderStatus(orderId, 'delivered');
    } catch (e) {
      debugPrint('markOrderDelivered API error: $e');
    }

    // Background silent sync with server
    await fetchOrders(silent: true);
  }

  Future<void> markOrderOutForDelivery(dynamic orderId) async {
    if (orderId == null) return;
    final sOrderId = orderId.toString().trim();

    final active = List<Map<String, dynamic>>.from(state.activeOrders);
    final idx = active.indexWhere((o) {
      final idStr = (o['id'] ?? o['order_id'])?.toString().trim();
      return idStr == sOrderId;
    });

    if (idx != -1) {
      // Copy before mutating so the previous state object isn't changed.
      active[idx] = Map<String, dynamic>.from(active[idx])
        ..['order_status'] = 'out_for_delivery'
        ..['status'] = 'out_for_delivery';
      state = state.copyWith(activeOrders: active);
    }

    try {
      await OrdersApi.updateOrderStatus(orderId, 'out_for_delivery');
    } catch (e) {
      debugPrint('markOrderOutForDelivery API error: $e');
    }

    await fetchOrders(silent: true);
  }
}

final riderOrdersProvider =
    NotifierProvider<RiderOrdersNotifier, RiderOrdersState>(() {
      return RiderOrdersNotifier();
    });
