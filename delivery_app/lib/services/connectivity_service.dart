import 'dart:async';
import 'package:connectivity_plus/connectivity_plus.dart';

class ConnectivityService {
  static final ConnectivityService _instance = ConnectivityService._internal();
  factory ConnectivityService() => _instance;
  ConnectivityService._internal();

  final Connectivity _connectivity = Connectivity();
  StreamSubscription<List<ConnectivityResult>>? _subscription;
  bool _isConnected = true;
  bool _isMonitoring = false;
  Timer? _reconnectTimer;
  Timer? _autoOffTimer;
  static const Duration _autoOffDelay = Duration(seconds: 10);
  static const Duration _reconnectCheckInterval = Duration(seconds: 5);

  Function(bool)? _onConnectivityChanged;
  Function()? _onAutoOffTriggered;
  Function(String)? _onShowAlert;

  bool get isConnected => _isConnected;
  bool get isMonitoring => _isMonitoring;

  void initialize({
    required Function(bool) onConnectivityChanged,
    required Function() onAutoOffTriggered,
    required Function(String) onShowAlert,
  }) {
    _onConnectivityChanged = onConnectivityChanged;
    _onAutoOffTriggered = onAutoOffTriggered;
    _onShowAlert = onShowAlert;
    _startMonitoring();
  }

  void _startMonitoring() {
    if (_isMonitoring) return;
    _isMonitoring = true;

    _subscription = _connectivity.onConnectivityChanged.listen((List<ConnectivityResult> results) {
      final hasInternet = results.any((r) => r != ConnectivityResult.none);
      _handleConnectivityChange(hasInternet);
    });

    _checkInitialConnectivity();
  }

  Future<void> _checkInitialConnectivity() async {
    final results = await _connectivity.checkConnectivity();
    final hasInternet = results.any((r) => r != ConnectivityResult.none);
    _handleConnectivityChange(hasInternet);
  }

  void _handleConnectivityChange(bool hasInternet) {
    if (_isConnected == hasInternet) return;

    _isConnected = hasInternet;
    _onConnectivityChanged?.call(hasInternet);

    if (hasInternet) {
      _cancelAutoOffTimer();
      _cancelReconnectTimer();
      _onShowAlert?.call('Internet connected. Resuming duty...');
    } else {
      _onShowAlert?.call('Internet lost. Waiting to reconnect...');
      _startAutoOffTimer();
      _startReconnectTimer();
    }
  }

  void _startAutoOffTimer() {
    _cancelAutoOffTimer();
    _autoOffTimer = Timer(_autoOffDelay, () {
      if (!_isConnected) {
        _onAutoOffTriggered?.call();
        _onShowAlert?.call('No internet for ${_autoOffDelay.inSeconds}s. Duty paused automatically.');
      }
    });
  }

  void _startReconnectTimer() {
    _cancelReconnectTimer();
    _reconnectTimer = Timer.periodic(_reconnectCheckInterval, (timer) async {
      final results = await _connectivity.checkConnectivity();
      final hasInternet = results.any((r) => r != ConnectivityResult.none);
      if (hasInternet) {
        _handleConnectivityChange(true);
        timer.cancel();
      }
    });
  }

  void _cancelAutoOffTimer() {
    _autoOffTimer?.cancel();
    _autoOffTimer = null;
  }

  void _cancelReconnectTimer() {
    _reconnectTimer?.cancel();
    _reconnectTimer = null;
  }

  Future<bool> checkConnectivityNow() async {
    final results = await _connectivity.checkConnectivity();
    _isConnected = results.any((r) => r != ConnectivityResult.none);
    return _isConnected;
  }

  void dispose() {
    _subscription?.cancel();
    _cancelAutoOffTimer();
    _cancelReconnectTimer();
    _isMonitoring = false;
    _onConnectivityChanged = null;
    _onAutoOffTriggered = null;
    _onShowAlert = null;
  }
}