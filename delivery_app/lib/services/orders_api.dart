import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import 'session_service.dart';

class OrdersApi {
  /// Fetch vendor / kitchen profile
  static Future<Map<String, dynamic>?> fetchVendorProfile({
    int? vendorId,
    String? phone,
  }) async {
    final headers = await SessionService.getSecurityHeaders();

    // 1. Try by vendorId
    if (vendorId != null) {
      try {
        final res = await http
            .get(
              Uri.parse('${ApiConfig.vendors}profile/$vendorId/'),
              headers: headers,
            )
            .timeout(const Duration(seconds: 8));

        if (res.statusCode >= 200 && res.statusCode < 300) {
          final body = jsonDecode(res.body);
          if (body is Map && body['data'] is Map) {
            return Map<String, dynamic>.from(body['data']);
          }
          if (body is Map) {
            return Map<String, dynamic>.from(body);
          }
        } else {
          debugPrint(
            'fetchVendorProfile by vendorId failed: ${res.statusCode} - ${res.body}',
          );
        }
      } catch (e) {
        debugPrint('fetchVendorProfile by vendorId error: $e');
      }
    }

    // 2. Try by phone number via Vendor Login endpoint
    if (phone != null && phone.isNotEmpty) {
      final cleanPhone = phone
          .replaceAll(' ', '')
          .replaceAll('-', '')
          .replaceAll('+91', '');
      try {
        final res = await http
            .post(
              Uri.parse(ApiConfig.vendorLogin),
              headers: headers,
              body: jsonEncode({'phone': cleanPhone}),
            )
            .timeout(const Duration(seconds: 8));

        if (res.statusCode >= 200 && res.statusCode < 300) {
          final decoded = jsonDecode(res.body);
          if (decoded is Map && decoded['data'] is Map) {
            return Map<String, dynamic>.from(decoded['data']);
          }
          if (decoded is Map && decoded['user'] is Map) {
            return Map<String, dynamic>.from(decoded['user']);
          }
          if (decoded is Map) {
            return Map<String, dynamic>.from(decoded);
          }
        } else {
          debugPrint(
            'fetchVendorProfile by phone failed: ${res.statusCode} - ${res.body}',
          );
        }
      } catch (e) {
        debugPrint('fetchVendorProfile by phone error: $e');
      }
    }

    return null;
  }

  /// Fetch all active kitchen orders
  static Future<List<Map<String, dynamic>>> fetchActiveDeliveryOrders() async {
    final userId = await SessionService.getUserId();
    if (userId == null) return [];
    final headers = await SessionService.getSecurityHeaders();

    final Map<dynamic, Map<String, dynamic>> orderMap = {};

    // Query only the endpoints that accept ?user_id= (kitchen-orders/?vendor_id=,
    // bare kitchen-orders/ return 400, and /orders/?status= returns 404).
    // Status filtering (e.g. out_for_delivery) happens in rider_orders_provider.
    try {
      final endpoints = [
        '${ApiConfig.orders}kitchen-orders/?user_id=$userId',
        '${ApiConfig.orders}my-orders/?user_id=$userId',
      ];

      for (final ep in endpoints) {
        try {
          final res = await http
              .get(Uri.parse(ep), headers: headers)
              .timeout(const Duration(seconds: 8));

          if (res.statusCode >= 200 && res.statusCode < 300) {
            final decoded = jsonDecode(res.body);
            List<dynamic> list = [];
            if (decoded is Map && decoded['data'] is List) {
              list = decoded['data'];
            } else if (decoded is Map && decoded['results'] is List) {
              list = decoded['results'];
            } else if (decoded is List) {
              list = decoded;
            }

            for (final item in list) {
              if (item is Map) {
                final id = item['id'] ?? item['order_id'];
                if (id != null) {
                  orderMap[id] = Map<String, dynamic>.from(item);
                }
              }
            }
          } else {
            debugPrint(
              'fetchActiveDeliveryOrders endpoint failed: $ep - ${res.statusCode}',
            );
          }
        } catch (e) {
          debugPrint('fetchActiveDeliveryOrders endpoint error: $ep - $e');
        }
      }
    } catch (e) {
      debugPrint('fetchActiveDeliveryOrders outer error: $e');
    }

    return orderMap.values.toList();
  }

  /// Update order status (e.g. 'delivered')
  static Future<bool> updateOrderStatus(dynamic orderId, String status) async {
    final parsedId = int.tryParse(orderId?.toString() ?? '') ?? orderId;
    final headers = await SessionService.getSecurityHeaders();

    // Try update-status endpoint first (matches backend)
    try {
      final res = await http
          .put(
            Uri.parse('${ApiConfig.orders}update-status/$parsedId/'),
            headers: headers,
            body: jsonEncode({'status': status, 'order_status': status}),
          )
          .timeout(const Duration(seconds: 8));

      if (res.statusCode >= 200 && res.statusCode < 300) {
        return true;
      } else {
        debugPrint('updateOrderStatus PUT failed: ${res.statusCode} - ${res.body}');
      }
    } catch (e) {
      debugPrint('updateOrderStatus PUT error: $e');
    }

    // Fallback patch
    try {
      final res = await http
          .patch(
            Uri.parse('${ApiConfig.orders}$parsedId/'),
            headers: headers,
            body: jsonEncode({'order_status': status, 'status': status}),
          )
          .timeout(const Duration(seconds: 8));

      if (res.statusCode >= 200 && res.statusCode < 300) {
        return true;
      } else {
        debugPrint(
          'updateOrderStatus PATCH failed: ${res.statusCode} - ${res.body}',
        );
      }
      return false;
    } catch (e) {
      debugPrint('updateOrderStatus PATCH error: $e');
      return false;
    }
  }

  /// Verify delivery OTP strictly against the backend server
  static Future<Map<String, dynamic>> verifyDeliveryOtp(
    dynamic orderId,
    String otp,
  ) async {
    final parsedId = int.tryParse(orderId?.toString() ?? '') ?? orderId;
    final headers = await SessionService.getSecurityHeaders();
    final cleanOtp = otp.trim();

    if (cleanOtp.isEmpty) {
      return {'success': false, 'message': 'Please enter the delivery OTP.'};
    }

    // 1. Primary: Verify against /api/orders/<id>/verify-delivery-otp/
    try {
      final res = await http
          .post(
            Uri.parse('${ApiConfig.orders}$parsedId/verify-delivery-otp/'),
            headers: headers,
            body: jsonEncode({'otp': cleanOtp}),
          )
          .timeout(const Duration(seconds: 10));

      final body = jsonDecode(res.body);
      if (res.statusCode >= 200 && res.statusCode < 300) {
        if (body is Map && body['success'] == true) {
          return {
            'success': true,
            'message': body['message'] ?? 'Order delivered successfully!',
          };
        }
      }

      // Backend returned error response (e.g., 400 Invalid OTP)
      String errorMsg = 'Invalid Delivery OTP. Please enter the correct OTP.';
      if (body is Map) {
        errorMsg = (body['error'] ?? body['message'] ?? errorMsg).toString();
      }
      return {'success': false, 'message': errorMsg};
    } catch (e) {
      debugPrint('verifyDeliveryOtp error: $e');
      return {
        'success': false,
        'message':
            'Could not connect to server. Please check your internet connection.',
      };
    }
  }

  /// Start Daily Duty: triggers daily batch of active subscriptions & generates fresh daily OTPs
  static Future<Map<String, dynamic>> startDailyDuty({
    int? vendorId,
    int? riderId,
  }) async {
    final headers = await SessionService.getSecurityHeaders();
    final vId = vendorId ?? (await SessionService.getUserId());
    if (vId == null) {
      return {'status': 'error', 'message': 'Not logged in'};
    }
    try {
      final res = await http
          .post(
            Uri.parse('${ApiConfig.orders}daily-delivery/start-duty/'),
            headers: headers,
            body: jsonEncode({'vendor_id': vId, 'rider_id': riderId ?? vId}),
          )
          .timeout(const Duration(seconds: 10));

      if (res.statusCode >= 200 && res.statusCode < 300) {
        final body = jsonDecode(res.body);
        if (body is Map) return Map<String, dynamic>.from(body);
      } else {
        debugPrint('startDailyDuty failed: ${res.statusCode} - ${res.body}');
      }
    } catch (e) {
      debugPrint('startDailyDuty error: $e');
    }
    return {'status': 'error', 'message': 'Could not start daily duty'};
  }

  /// Fetch today's summary of subscription deliveries (locked, out for delivery, delivered)
  static Future<Map<String, dynamic>?> fetchTodaySummary({
    int? vendorId,
  }) async {
    final headers = await SessionService.getSecurityHeaders();
    final vId = vendorId ?? (await SessionService.getUserId());
    if (vId == null) return null;
    try {
      final res = await http
          .get(
            Uri.parse(
              '${ApiConfig.orders}daily-delivery/today-summary/?vendor_id=$vId',
            ),
            headers: headers,
          )
          .timeout(const Duration(seconds: 8));

      if (res.statusCode >= 200 && res.statusCode < 300) {
        final body = jsonDecode(res.body);
        if (body is Map) return Map<String, dynamic>.from(body);
      } else {
        debugPrint('fetchTodaySummary failed: ${res.statusCode} - ${res.body}');
      }
    } catch (e) {
      debugPrint('fetchTodaySummary error: $e');
    }
    return null;
  }
}
