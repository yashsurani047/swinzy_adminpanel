import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart' show debugPrint;
import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import 'session_service.dart';

/// REST + WebSocket helpers for the in-delivery chat with the customer.
/// Backend: `/api/orders/{id}/chat/`
class RiderChatApi {
  static const String role = 'rider';

  static String _chatUrl(int orderId) => '${ApiConfig.orders}$orderId/chat/';

  /// Authenticated socket URL: the backend rejects chat sockets without a
  /// login token that matches this order's delivery partner.
  static Future<Uri> socketUri(int orderId, int riderId) async {
    final uri = Uri.parse(
      '${ApiConfig.baseWsUrl}/orders/chat/$orderId/$role/$riderId/',
    );
    final token = await SessionService.getToken();
    if (token == null || token.isEmpty) return uri;
    return uri.replace(queryParameters: {'token': token});
  }

  static String newClientMessageId() {
    final r = Random.secure();
    return '${DateTime.now().microsecondsSinceEpoch}-${r.nextInt(1 << 32)}';
  }

  static Future<Map<String, dynamic>?> fetch(
    int orderId,
    int riderId, {
    int? afterId,
  }) async {
    try {
      final uri = Uri.parse(_chatUrl(orderId)).replace(
        queryParameters: {
          'role': role,
          'sender_id': '$riderId',
          if (afterId != null) 'after_id': '$afterId',
        },
      );
      final res = await http
          .get(uri, headers: await SessionService.getSecurityHeaders())
          .timeout(const Duration(seconds: 8));
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body);
        if (body is Map<String, dynamic>) return body;
      }
      debugPrint('[RiderChat] fetch ${res.statusCode}: ${res.body}');
    } catch (e) {
      debugPrint('[RiderChat] fetch error: $e');
    }
    return null;
  }

  static Future<Map<String, dynamic>> send(
    int orderId,
    int riderId,
    String message, {
    required String clientMessageId,
    bool isQuickReply = false,
  }) async {
    final res = await http
        .post(
          Uri.parse(_chatUrl(orderId)),
          headers: await SessionService.getSecurityHeaders(),
          body: jsonEncode({
            'role': role,
            'sender_id': riderId,
            'message': message,
            'message_type': isQuickReply ? 'quick_reply' : 'text',
            'client_message_id': clientMessageId,
          }),
        )
        .timeout(const Duration(seconds: 10));
    final body = jsonDecode(res.body);
    if ((res.statusCode == 200 || res.statusCode == 201) &&
        body is Map &&
        body['message'] is Map) {
      return Map<String, dynamic>.from(body['message']);
    }
    throw Exception(
      body is Map && body['error'] != null
          ? body['error'].toString()
          : 'Message not sent',
    );
  }

  static Future<void> markRead(int orderId, int riderId) async {
    try {
      await http.post(
        Uri.parse('${_chatUrl(orderId)}read/'),
        headers: await SessionService.getSecurityHeaders(),
        body: jsonEncode({'role': role, 'sender_id': riderId}),
      );
    } catch (_) {}
  }
}
