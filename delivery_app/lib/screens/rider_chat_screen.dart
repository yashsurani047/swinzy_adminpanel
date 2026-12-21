import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import '../services/rider_chat_api.dart';
import '../services/session_service.dart';
import '../theme/app_theme.dart';
import '../widgets/custom_toast.dart';

/// Rapido-style chat between the rider and the customer.
/// Open only while the order is out for delivery; read-only afterwards.
class RiderChatScreen extends StatefulWidget {
  final int orderId;
  final String? partnerName;

  const RiderChatScreen({
    super.key,
    required this.orderId,
    this.partnerName,
    this.partnerPhone,
  });

  final String? partnerPhone;

  @override
  State<RiderChatScreen> createState() => _RiderChatScreenState();
}

class _ChatMsg {
  final int? id;
  final String clientId;
  final String role;
  final String text;
  final DateTime time;
  bool isRead;
  bool pending;
  bool failed = false;
  final bool isQuick;

  _ChatMsg({
    required this.id,
    required this.clientId,
    required this.role,
    required this.text,
    required this.time,
    this.isRead = false,
    this.pending = false,
    this.isQuick = false,
  });

  factory _ChatMsg.fromJson(Map<String, dynamic> j) => _ChatMsg(
    id: (j['id'] as num?)?.toInt(),
    clientId: (j['client_message_id'] ?? 'srv-${j['id']}').toString(),
    role: (j['sender_role'] ?? '').toString(),
    text: (j['message'] ?? '').toString(),
    time:
        DateTime.tryParse(j['created_at']?.toString() ?? '')?.toLocal() ??
        DateTime.now(),
    isRead: j['is_read'] == true,
    isQuick: j['message_type'] == 'quick_reply',
  );
}

class _RiderChatScreenState extends State<RiderChatScreen>
    with WidgetsBindingObserver {
  static const Color _accent = AppTheme.black;
  static const Color _chip = AppTheme.primaryDark;
  static const String _me = RiderChatApi.role;

  final _input = TextEditingController();
  final _scroll = ScrollController();
  final List<_ChatMsg> _messages = [];

  int? _userId;
  bool _loading = true;
  bool _chatEnabled = false;
  bool _otherTyping = false;
  String _partnerName = 'Customer';
  String? _partnerPhone;
  List<String> _quickReplies = const [];

  WebSocketChannel? _ws;
  StreamSubscription? _wsSub;
  bool _wsConnected = false;
  int _wsRetries = 0;
  Timer? _reconnectTimer;
  Timer? _pollTimer;
  Timer? _typingOffTimer;
  Timer? _typingSendThrottle;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (widget.partnerName != null && widget.partnerName!.trim().isNotEmpty) {
      _partnerName = widget.partnerName!;
    }
    _partnerPhone = widget.partnerPhone;
    WidgetsBinding.instance.addPostFrameCallback((_) => _bootstrap());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _closeSocket();
    _reconnectTimer?.cancel();
    _pollTimer?.cancel();
    _typingOffTimer?.cancel();
    _typingSendThrottle?.cancel();
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _userId != null) {
      _refresh();
      if (!_wsConnected) {
        // Give the socket a fresh retry budget when the user comes back.
        _wsRetries = 0;
        _connectSocket();
      }
    }
  }

  // ─── Data ───

  Future<void> _bootstrap() async {
    _userId = await SessionService.getUserId();
    if (!mounted) return;
    if (_userId == null) {
      setState(() => _loading = false);
      return;
    }
    await _refresh(full: true);
    if (!mounted) return;
    unawaited(_connectSocket());
    // Polling safety net while the socket is down
    _pollTimer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (!_wsConnected) _refresh();
    });
  }

  int? get _lastServerId {
    for (var i = _messages.length - 1; i >= 0; i--) {
      if (_messages[i].id != null) return _messages[i].id;
    }
    return null;
  }

  Future<void> _refresh({bool full = false}) async {
    final data = await RiderChatApi.fetch(
      widget.orderId,
      _userId!,
      afterId: full ? null : _lastServerId,
    );
    if (!mounted) return;
    if (data != null) {
      _applyMeta(data['meta']);
      final list = (data['messages'] as List? ?? [])
          .whereType<Map>()
          .map((m) => _ChatMsg.fromJson(Map<String, dynamic>.from(m)))
          .toList();
      if (full) {
        _messages
          ..removeWhere((m) => !m.pending && !m.failed)
          ..insertAll(0, list);
      } else {
        list.forEach(_upsert);
      }
    }
    setState(() => _loading = false);
    _markReadIfNeeded();
    _scrollToBottom();
  }

  void _applyMeta(dynamic meta) {
    if (meta is! Map) return;
    _chatEnabled = meta['chat_enabled'] == true;
    final customer = meta['customer'];
    if (customer is Map) {
      final n = (customer['name'] ?? '').toString().trim();
      if (n.isNotEmpty) _partnerName = n;
      final p = (customer['phone'] ?? '').toString().trim();
      if (p.isNotEmpty) _partnerPhone = p;
    }
    final qr = meta['quick_replies'];
    if (qr is List) _quickReplies = qr.map((e) => e.toString()).toList();
  }

  void _upsert(_ChatMsg incoming) {
    final idx = _messages.indexWhere(
      (m) =>
          (incoming.id != null && m.id == incoming.id) ||
          m.clientId == incoming.clientId,
    );
    if (idx >= 0) {
      _messages[idx] = incoming;
    } else {
      _messages.add(incoming);
    }
  }

  void _markReadIfNeeded() {
    final hasUnread = _messages.any((m) => m.role != _me && !m.isRead);
    if (!hasUnread || _userId == null) return;
    for (final m in _messages) {
      if (m.role != _me) m.isRead = true;
    }
    if (_wsConnected) {
      _ws?.sink.add(jsonEncode({'action': 'read'}));
    } else {
      RiderChatApi.markRead(widget.orderId, _userId!);
    }
  }

  // ─── WebSocket ───

  int _connectAttempt = 0;

  Future<void> _connectSocket() async {
    if (!mounted || _userId == null || _wsRetries > 5) return;
    _closeSocket();
    final attempt = ++_connectAttempt;
    final uri = await RiderChatApi.socketUri(widget.orderId, _userId!);
    // A newer connect (or dispose) happened while reading the token
    if (!mounted || attempt != _connectAttempt) return;
    try {
      final ch = WebSocketChannel.connect(uri);
      _ws = ch;
      unawaited(
        ch.ready
            .then((_) {
              if (!identical(_ws, ch)) return;
              _wsRetries = 0;
              if (mounted) setState(() => _wsConnected = true);
            })
            // A failed handshake also surfaces via stream onError/onDone, which
            // already schedules the reconnect — don't count the failure twice.
            .catchError((Object _) {}),
      );
      void onClosed() {
        // Ignore close events from a socket we've already replaced.
        if (identical(_ws, ch)) _scheduleReconnect();
      }

      _wsSub = ch.stream.listen(
        _onSocketEvent,
        onDone: onClosed,
        onError: (_) => onClosed(),
        cancelOnError: true,
      );
    } catch (_) {
      _scheduleReconnect();
    }
  }

  void _closeSocket() {
    _wsSub?.cancel();
    _wsSub = null;
    _ws?.sink.close();
    _ws = null;
    _wsConnected = false;
  }

  void _scheduleReconnect() {
    if (!mounted) return;
    setState(() => _wsConnected = false);
    _reconnectTimer?.cancel();
    _wsRetries++;
    _reconnectTimer = Timer(
      Duration(seconds: (2 * _wsRetries).clamp(2, 20)),
      _connectSocket,
    );
  }

  void _onSocketEvent(dynamic raw) {
    Map<String, dynamic> e;
    try {
      e = Map<String, dynamic>.from(jsonDecode(raw.toString()));
    } catch (_) {
      return;
    }
    if (!mounted) return;
    switch (e['type']) {
      case 'chat_init':
        _applyMeta(e['meta']);
        for (final m in (e['messages'] as List? ?? []).whereType<Map>()) {
          _upsert(_ChatMsg.fromJson(Map<String, dynamic>.from(m)));
        }
        _messages.sort((a, b) => a.time.compareTo(b.time));
        setState(() => _loading = false);
        _markReadIfNeeded();
        _scrollToBottom();
      case 'chat_message':
        final m = _ChatMsg.fromJson(Map<String, dynamic>.from(e['message']));
        setState(() {
          _upsert(m);
          if (m.role != _me) _otherTyping = false;
        });
        if (m.role != _me) HapticFeedback.lightImpact();
        _markReadIfNeeded();
        _scrollToBottom();
      case 'chat_read':
        if (e['reader_role'] != _me) {
          final ids = (e['message_ids'] as List? ?? []).toSet();
          setState(() {
            for (final m in _messages) {
              if (m.role == _me && ids.contains(m.id)) m.isRead = true;
            }
          });
        }
      case 'chat_typing':
        setState(() => _otherTyping = e['is_typing'] == true);
        _typingOffTimer?.cancel();
        _typingOffTimer = Timer(const Duration(seconds: 4), () {
          if (mounted) setState(() => _otherTyping = false);
        });
      case 'chat_status':
        setState(() => _chatEnabled = e['chat_enabled'] == true);
    }
  }

  void _sendTyping() {
    if (!_wsConnected || _typingSendThrottle?.isActive == true) return;
    _ws?.sink.add(jsonEncode({'action': 'typing', 'is_typing': true}));
    _typingSendThrottle = Timer(const Duration(seconds: 3), () {});
  }

  // ─── Sending ───

  Future<void> _send(String text, {bool quick = false, _ChatMsg? retry}) async {
    final clean = text.trim();
    if (clean.isEmpty || _userId == null) return;
    if (!_chatEnabled) {
      CustomToast.show(context, 'Chat is available only during delivery');
      return;
    }
    unawaited(HapticFeedback.selectionClick());

    final msg =
        retry ??
        _ChatMsg(
          id: null,
          clientId: RiderChatApi.newClientMessageId(),
          role: _me,
          text: clean,
          time: DateTime.now(),
          pending: true,
          isQuick: quick,
        );
    setState(() {
      if (retry == null) {
        _messages.add(msg);
        _input.clear();
      } else {
        retry
          ..failed = false
          ..pending = true;
      }
    });
    _scrollToBottom();

    try {
      final saved = await RiderChatApi.send(
        widget.orderId,
        _userId!,
        clean,
        clientMessageId: msg.clientId,
        isQuickReply: msg.isQuick,
      );
      if (!mounted) return;
      setState(() => _upsert(_ChatMsg.fromJson(saved)));
    } catch (e) {
      if (!mounted) return;
      setState(() {
        msg
          ..pending = false
          ..failed = true;
      });
      final err = e.toString().replaceFirst('Exception: ', '');
      if (err.contains('out for delivery')) {
        setState(() => _chatEnabled = false);
      }
      CustomToast.show(context, err, isError: true);
    }
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  // ─── UI ───

  @override
  Widget build(BuildContext context) {
    final isDark = false;
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: _buildAppBar(context),
      body: Column(
        children: [
          _buildStatusStrip(isDark),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator(color: _accent))
                : _messages.isEmpty
                ? _buildEmpty()
                : ListView.builder(
                    controller: _scroll,
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                    itemCount: _messages.length + (_otherTyping ? 1 : 0),
                    itemBuilder: (context, i) {
                      if (i == _messages.length) return _buildTypingBubble();
                      final m = _messages[i];
                      final showDay =
                          i == 0 || !_sameDay(_messages[i - 1].time, m.time);
                      return Column(
                        children: [
                          if (showDay) _buildDayChip(m.time),
                          _buildBubble(m, isDark),
                        ],
                      );
                    },
                  ),
          ),
          if (_chatEnabled) _buildQuickReplies(isDark),
          if (_chatEnabled) _buildComposer(isDark) else _buildClosedBar(isDark),
        ],
      ),
    );
  }

  PreferredSizeWidget _buildAppBar(BuildContext context) {
    final initial = _partnerName.isNotEmpty
        ? _partnerName[0].toUpperCase()
        : 'D';
    return AppBar(
      backgroundColor: Colors.white,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      titleSpacing: 0,
      leading: IconButton(
        icon: const Icon(
          Icons.arrow_back_ios_new,
          size: 18,
          color: AppTheme.textPrimary,
        ),
        onPressed: () => Navigator.pop(context),
      ),
      title: Row(
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: _accent.withValues(alpha: 0.14),
                child: Text(
                  initial,
                  style: AppTypography.sectionHeading(
                    fontSize: 16,
                    color: _accent,
                  ),
                ),
              ),
              Positioned(
                right: -1,
                bottom: -1,
                child: Container(
                  width: 12,
                  height: 12,
                  decoration: BoxDecoration(
                    color: _chatEnabled ? _accent : Colors.grey,
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 2),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _partnerName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTypography.sectionHeading(
                    fontSize: 15.5,
                    color: AppTheme.textPrimary,
                  ),
                ),
                Text(
                  _otherTyping
                      ? 'typing…'
                      : 'Customer • Order #${widget.orderId}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTypography.smallLabel(
                    fontSize: 11.5,
                    color: _otherTyping ? _accent : AppTheme.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      actions: [
        if ((_partnerPhone ?? '').isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(right: 10),
            child: IconButton.filledTonal(
              onPressed: _callCustomer,
              icon: const Icon(Icons.phone_rounded, size: 19),
              style: IconButton.styleFrom(
                backgroundColor: AppTheme.successLight,
                foregroundColor: AppTheme.successDark,
              ),
              tooltip: 'Call customer',
            ),
          ),
      ],
    );
  }

  Future<void> _callCustomer() async {
    final clean = (_partnerPhone ?? '').replaceAll(RegExp('[^0-9+]'), '');
    if (clean.isEmpty) return;
    try {
      await launchUrl(Uri.parse('tel:$clean'));
    } catch (_) {
      if (mounted) {
        CustomToast.show(context, 'Could not start the call', isError: true);
      }
    }
  }

  Widget _buildStatusStrip(bool isDark) {
    final color = _chatEnabled ? _accent : AppTheme.textSecondary;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      color: color.withValues(alpha: isDark ? 0.14 : 0.08),
      child: Row(
        children: [
          Icon(
            _chatEnabled
                ? Icons.delivery_dining_rounded
                : Icons.check_circle_outline_rounded,
            size: 15,
            color: color,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              _chatEnabled
                  ? 'Out for delivery • Chat with the customer'
                  : 'Chat is closed for this order',
              style: AppTypography.smallLabel(
                fontWeight: FontWeight.w600,
                color: color,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmpty() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: _accent.withValues(alpha: 0.10),
                shape: BoxShape.circle,
              ),
              child: const Center(
                child: Icon(
                  Icons.chat_bubble_outline_rounded,
                  size: 32,
                  color: _accent,
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              _chatEnabled ? 'Message the customer' : 'No messages',
              style: AppTypography.sectionHeading(
                fontSize: 16,
                color: AppTheme.textPrimary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              _chatEnabled
                  ? 'Ask for directions or let them know you have arrived.'
                  : 'Chat opens when the order is out for delivery.',
              textAlign: TextAlign.center,
              style: AppTypography.normal(
                fontSize: 13,
                color: AppTheme.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }

  bool _sameDay(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;

  Widget _buildDayChip(DateTime t) {
    final now = DateTime.now();
    final label = _sameDay(t, now)
        ? 'Today'
        : DateFormat('d MMM yyyy').format(t);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: const Color(0xFFF1F5F9),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(
          label,
          style: AppTypography.smallLabel(
            fontSize: 11,
            fontWeight: FontWeight.w600,
            color: AppTheme.textSecondary,
          ),
        ),
      ),
    );
  }

  Widget _buildBubble(_ChatMsg m, bool isDark) {
    final mine = m.role == _me;
    final bg = mine ? _accent : Colors.white;
    final fg = mine ? Colors.white : AppTheme.textPrimary;
    final metaColor = mine
        ? Colors.white.withValues(alpha: 0.8)
        : AppTheme.textSecondary;

    Widget status = const SizedBox.shrink();
    if (mine) {
      if (m.failed) {
        status = const Icon(
          Icons.error_outline_rounded,
          size: 14,
          color: Colors.white,
        );
      } else if (m.pending) {
        status = Icon(Icons.schedule_rounded, size: 13, color: metaColor);
      } else {
        status = Icon(
          m.isRead ? Icons.done_all_rounded : Icons.done_rounded,
          size: 15,
          color: m.isRead ? const Color(0xFFBFDBFE) : metaColor,
        );
      }
    }

    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: GestureDetector(
        onTap: m.failed ? () => _send(m.text, retry: m) : null,
        child: Container(
          constraints: BoxConstraints(
            maxWidth: MediaQuery.sizeOf(context).width * 0.76,
          ),
          margin: const EdgeInsets.symmetric(vertical: 3),
          padding: const EdgeInsets.fromLTRB(12, 9, 10, 7),
          decoration: BoxDecoration(
            color: m.failed ? const Color(0xFFDC2626) : bg,
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(16),
              topRight: const Radius.circular(16),
              bottomLeft: Radius.circular(mine ? 16 : 4),
              bottomRight: Radius.circular(mine ? 4 : 16),
            ),
            border: mine
                ? null
                : Border.all(
                    color: isDark
                        ? Colors.white.withValues(alpha: 0.06)
                        : Colors.black.withValues(alpha: 0.05),
                  ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  m.text,
                  style: AppTypography.normal(
                    fontSize: 14.5,
                    color: fg,
                    height: 1.3,
                  ),
                ),
              ),
              const SizedBox(height: 3),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    m.failed
                        ? 'Not sent • Tap to retry'
                        : DateFormat('h:mm a').format(m.time),
                    style: AppTypography.smallLabel(
                      fontSize: 10.5,
                      color: m.failed ? Colors.white : metaColor,
                    ),
                  ),
                  if (mine) ...[const SizedBox(width: 4), status],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTypingBubble() {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Text(
          'typing…',
          style: AppTypography.smallLabel(color: AppTheme.textSecondary),
        ),
      ),
    );
  }

  Widget _buildQuickReplies(bool isDark) {
    if (_quickReplies.isEmpty) return const SizedBox.shrink();
    return SizedBox(
      height: 44,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        itemCount: _quickReplies.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (context, i) {
          final q = _quickReplies[i];
          return InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: () => _send(q, quick: true),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: _chip.withValues(alpha: isDark ? 0.14 : 0.07),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: _chip.withValues(alpha: 0.35)),
              ),
              child: Text(
                q,
                style: AppTypography.smallLabel(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: _chip,
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildComposer(bool isDark) {
    return Container(
      padding: EdgeInsets.fromLTRB(
        12,
        8,
        12,
        8 + MediaQuery.of(context).padding.bottom,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppTheme.border)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(22),
              ),
              child: TextField(
                controller: _input,
                minLines: 1,
                maxLines: 4,
                maxLength: 500,
                textCapitalization: TextCapitalization.sentences,
                onChanged: (_) {
                  _sendTyping();
                  setState(() {});
                },
                onSubmitted: _send,
                style: AppTypography.normal(
                  fontSize: 14.5,
                  color: AppTheme.textPrimary,
                ),
                decoration: InputDecoration(
                  hintText: 'Type a message…',
                  hintStyle: AppTypography.normal(
                    color: AppTheme.textSecondary,
                  ),
                  counterText: '',
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(vertical: 12),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          AnimatedScale(
            duration: const Duration(milliseconds: 150),
            scale: _input.text.trim().isEmpty ? 0.9 : 1.0,
            child: Material(
              color: _input.text.trim().isEmpty
                  ? _accent.withValues(alpha: 0.45)
                  : _accent,
              shape: const CircleBorder(),
              child: InkWell(
                customBorder: const CircleBorder(),
                onTap: () => _send(_input.text),
                child: const SizedBox(
                  width: 46,
                  height: 46,
                  child: Center(
                    child: Icon(
                      Icons.send_rounded,
                      color: Colors.white,
                      size: 20,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildClosedBar(bool isDark) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(
        16,
        14,
        16,
        14 + MediaQuery.of(context).padding.bottom,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppTheme.border)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(
            Icons.lock_outline_rounded,
            size: 16,
            color: AppTheme.textSecondary,
          ),
          const SizedBox(width: 8),
          Flexible(
            child: Text(
              'Chat is available only while the order is out for delivery',
              textAlign: TextAlign.center,
              style: AppTypography.smallLabel(
                fontSize: 12.5,
                color: AppTheme.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Local typography (mirrors the customer app's AppTypography API).
class AppTypography {
  static TextStyle sectionHeading({
    double fontSize = 18,
    Color? color,
    FontWeight fontWeight = FontWeight.w700,
  }) => GoogleFonts.plusJakartaSans(
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color,
    letterSpacing: -0.3,
  );

  static TextStyle normal({
    double fontSize = 14,
    Color? color,
    FontWeight fontWeight = FontWeight.w400,
    double? height,
  }) => GoogleFonts.manrope(
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color,
    height: height,
  );

  static TextStyle smallLabel({
    double fontSize = 12,
    Color? color,
    FontWeight fontWeight = FontWeight.w500,
  }) => GoogleFonts.manrope(
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color,
  );
}
