import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import 'session_service.dart';

class AuthService {
  /// Pulls the access token from either the top level or a nested `data` map.
  static String _extractToken(dynamic data) {
    if (data is! Map) return '';
    final nested = data['data'];
    final token = data['access_token'] ??
        data['token'] ??
        (nested is Map ? (nested['access_token'] ?? nested['token']) : null);
    return token?.toString() ?? '';
  }

  /// Rejects responses that don't carry a real token and user id, so the
  /// caller falls through to the next strategy (or fails) instead of
  /// persisting a half-valid session.
  static Map<String, dynamic> _requireValid(Map<String, dynamic> result) {
    final token = (result['token'] ?? '').toString();
    final id = int.tryParse(result['id']?.toString() ?? '');
    if (token.isEmpty || id == null || id <= 0) {
      throw const FormatException('Login response missing token or user id');
    }
    result['id'] = id;
    return result;
  }
  /// Send OTP to Mobile Number via APITxT SMS
  static Future<void> sendOtp({
    required String phoneNumber,
    required Function(String verificationId, int? resendToken) onCodeSent,
    required Function(String errorMessage) onError,
    dynamic onAutoVerified,
    int? resendToken,
  }) async {
    final String formattedPhone = phoneNumber
        .trim()
        .replaceAll(' ', '')
        .replaceAll('-', '')
        .replaceAll('+91', '');

    if (formattedPhone.length != 10) {
      onError('Please enter a valid 10-digit mobile number.');
      return;
    }

    try {
      final headers = await SessionService.getSecurityHeaders();
      final res = await http
          .post(
            Uri.parse(ApiConfig.sendMobileOtp),
            headers: headers,
            body: jsonEncode({'phone': formattedPhone}),
          )
          .timeout(const Duration(seconds: 15));

      final data = jsonDecode(res.body);

      if (res.statusCode >= 200 && res.statusCode < 300 && data['status'] == 'success') {
        onCodeSent('apitxt_session', null);
      } else {
        final errorMsg = data['message'] ?? data['error'] ?? 'Failed to send SMS OTP.';
        onError(errorMsg);
      }
    } catch (e) {
      debugPrint('Error sending OTP via APITxT: $e');
      onError('Failed to connect to authentication server. Please try again.');
    }
  }

  /// Verify OTP code via backend APITxT hash verification
  static Future<Map<String, dynamic>> verifyOtp({
    String? verificationId,
    required String smsCode,
    String? phoneNumber,
  }) async {
    final cleanPhone = (phoneNumber ?? '')
        .replaceAll(' ', '')
        .replaceAll('-', '')
        .replaceAll('+91', '')
        .trim();

    final cleanOtp = smsCode.trim();

    try {
      final headers = await SessionService.getSecurityHeaders();
      final res = await http
          .post(
            Uri.parse(ApiConfig.verifyMobileOtp),
            headers: headers,
            body: jsonEncode({
              'phone': cleanPhone,
              'otp': cleanOtp,
            }),
          )
          .timeout(const Duration(seconds: 15));

      final data = jsonDecode(res.body);

      if (res.statusCode >= 200 && res.statusCode < 300 && data['status'] == 'success') {
        return data;
      } else {
        final errorMsg = data['message'] ?? data['error'] ?? 'Invalid OTP code.';
        throw Exception(errorMsg);
      }
    } catch (e) {
      debugPrint('Error verifying OTP: $e');
      rethrow;
    }
  }

  /// Login vendor / rider and get profile data
  static Future<Map<String, dynamic>> loginRider(String mobileNumber) async {
    final cleanPhone = mobileNumber.replaceAll(' ', '').replaceAll('-', '').replaceAll('+91', '');

    try {
      final res = await http.post(
        Uri.parse(ApiConfig.vendorLogin),
        headers: await SessionService.getSecurityHeaders(),
        body: jsonEncode({'phone': cleanPhone}),
      ).timeout(const Duration(seconds: 10));

      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final vendorData = data['data'] ?? data;
        return _requireValid({
          'id': vendorData['id'],
          'name': vendorData['name'] ?? 'Vendor',
          'restaurant_name': vendorData['restaurant_name'] ?? 'Partner Kitchen',
          'phone': vendorData['phone'] ?? cleanPhone,
          'token': _extractToken(data),
          'role': 'vendor',
        });
      }
    } catch (e) {
      debugPrint('[AuthService] Vendor login failed: $e');
    }

    try {
      final res = await http.post(
        Uri.parse(ApiConfig.userLoginRegister),
        headers: await SessionService.getSecurityHeaders(),
        body: jsonEncode({'phone': cleanPhone}),
      ).timeout(const Duration(seconds: 10));

      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final userData = data['data'] ?? data;
        return _requireValid({
          'id': userData['id'],
          'name': userData['name'] ?? 'Rider',
          'restaurant_name': 'Delivery Fleet',
          'phone': userData['phone'] ?? cleanPhone,
          'token': _extractToken(data),
          'role': 'rider',
        });
      }
    } catch (e) {
      debugPrint('[AuthService] User login fallback failed: $e');
    }

    // Never fabricate a session: without a server-issued token the rider
    // must not be logged in (previously this returned a fake user #1).
    throw Exception('Login failed. Please check your connection and try again.');
  }

  /// Login or register rider using Google Account Email
  static Future<Map<String, dynamic>> loginWithGoogleRider({
    required String email,
    String? idToken,
    String? name,
    String? profileImage,
  }) async {
    final cleanEmail = email.trim().toLowerCase();

    // 1. Try vendor login with email (vendors & riders share auth backend)
    try {
      final res = await http
          .post(
            Uri.parse(ApiConfig.vendorLogin),
            headers: await SessionService.getSecurityHeaders(),
            body: jsonEncode({
              'email': cleanEmail,
              // Backend must verify this Google ID token server-side instead
              // of trusting the email field alone.
              if (idToken != null) 'id_token': idToken,
              if (name != null) 'name': name,
              if (profileImage != null) 'profile_image': profileImage,
            }),
          )
          .timeout(const Duration(seconds: 10));

      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final vendorData = data['data'] ?? data;
        return _requireValid({
          'id': vendorData['id'],
          'name': vendorData['name'] ?? name ?? 'Rider',
          'restaurant_name': vendorData['restaurant_name'] ?? 'Delivery Fleet',
          'phone': vendorData['phone'] ?? '',
          'email': cleanEmail,
          'token': _extractToken(data),
          'role': 'rider',
        });
      }
    } catch (e) {
      debugPrint('[AuthService] Google vendor login attempt note: $e');
    }

    // 2. Fallback to google-login endpoint
    try {
      final res = await http
          .post(
            Uri.parse(ApiConfig.googleLogin),
            headers: await SessionService.getSecurityHeaders(),
            body: jsonEncode({
              'email': cleanEmail,
              // Backend must verify this Google ID token server-side instead
              // of trusting the email field alone.
              if (idToken != null) 'id_token': idToken,
              if (name != null) 'name': name,
              if (profileImage != null) 'profile_image': profileImage,
            }),
          )
          .timeout(const Duration(seconds: 10));

      if (res.statusCode >= 200 && res.statusCode < 300) {
        final data = jsonDecode(res.body);
        final userData = data['data']?['user'] ?? data['data'] ?? data;
        final token = _extractToken(data);
        return _requireValid({
          'id': userData['id'],
          'name': userData['name'] ?? name ?? 'Rider',
          'restaurant_name': 'Delivery Fleet',
          'phone': userData['phone'] ?? '',
          'email': cleanEmail,
          'token': token,
          'role': 'rider',
        });
      }
    } catch (e) {
      debugPrint('[AuthService] Google user login fallback note: $e');
    }

    // Never fabricate a session: without a server-issued token the rider
    // must not be logged in (previously this returned a fake user #1).
    throw Exception('Login failed. Please check your connection and try again.');
  }

  /// Sign out rider and clear all session storage
  static Future<void> logout() async {
    await SessionService.clearSession();
  }

  /// Sign out alias
  static Future<void> signOut() async {
    await logout();
  }
}

