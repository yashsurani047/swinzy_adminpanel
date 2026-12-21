import 'dart:convert';
import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class SessionService {
  static const String _keyToken = 'rider_token';
  static const String _keyPhone = 'rider_phone';
  static const String _keyUserId = 'rider_user_id';
  static const String _keyUserData = 'rider_user_data';
  static const String _keyIsOnline = 'rider_is_online';
  static const String _keyDeviceHash = 'rider_device_hash';
  static const String _keySessionId = 'rider_session_id';
  static const String _keyOtpAttempts = 'otp_attempts';
  static const String _keyOtpLockoutUntil = 'otp_lockout_until';
  static const String _keyDeviceHashCreated = 'device_hash_created';

  static const _secureStorage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
    iOptions: IOSOptions(accessibility: KeychainAccessibility.first_unlock_this_device),
  );

  // OTP Rate Limiting
  static const int _maxOtpAttempts = 5;
  static const Duration _lockoutDuration = Duration(minutes: 15);
  static const Duration _deviceHashRotationPeriod = Duration(days: 30);

  static Future<String> getDeviceHash() async {
    String? hash = await _secureStorage.read(key: _keyDeviceHash);
    final createdStr = await _secureStorage.read(key: _keyDeviceHashCreated);
    
    if (hash == null || createdStr == null) {
      hash = _generateRandomString(32);
      await _secureStorage.write(key: _keyDeviceHash, value: hash);
      await _secureStorage.write(key: _keyDeviceHashCreated, value: DateTime.now().toIso8601String());
      return hash;
    }

    // Rotate device hash periodically
    final created = DateTime.tryParse(createdStr);
    if (created != null && DateTime.now().difference(created) > _deviceHashRotationPeriod) {
      hash = _generateRandomString(32);
      await _secureStorage.write(key: _keyDeviceHash, value: hash);
      await _secureStorage.write(key: _keyDeviceHashCreated, value: DateTime.now().toIso8601String());
    }
    return hash;
  }

  static Future<String> getSessionId() async {
    String? sessionId = await _secureStorage.read(key: _keySessionId);
    if (sessionId == null) {
      sessionId = _generateRandomString(32);
      await _secureStorage.write(key: _keySessionId, value: sessionId);
    }
    return sessionId;
  }

  static String _generateRandomString(int length) {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    final rand = Random.secure();
    return String.fromCharCodes(
      Iterable.generate(length, (_) => chars.codeUnitAt(rand.nextInt(chars.length))),
    );
  }

  // Input Sanitization
  static String sanitizePhone(String phone) {
    return phone.replaceAll(RegExp('[^0-9+]'), '');
  }

  static String sanitizeOtp(String otp) {
    return otp.replaceAll(RegExp('[^0-9]'), '');
  }

  static bool isValidIndianPhone(String phone) {
    final clean = sanitizePhone(phone);
    // Indian mobile: 10 digits, optionally prefixed with +91 or 91
    final regex = RegExp(r'^(?:\+91|91)?[6-9]\d{9}$');
    return regex.hasMatch(clean);
  }

  static bool isValidOtp(String otp) {
    final clean = sanitizeOtp(otp);
    return clean.length == 6 || clean.length == 4; // Support both 6-digit (Firebase) and 4-digit (delivery)
  }

  // OTP Rate Limiting
  static Future<bool> canRequestOtp() async {
    final prefs = await SharedPreferences.getInstance();
    final lockoutUntilStr = prefs.getString(_keyOtpLockoutUntil);
    if (lockoutUntilStr != null) {
      final lockoutUntil = DateTime.tryParse(lockoutUntilStr);
      if (lockoutUntil != null && DateTime.now().isBefore(lockoutUntil)) {
        return false;
      }
    }
    return true;
  }

  static Future<int> getRemainingOtpAttempts() async {
    final prefs = await SharedPreferences.getInstance();
    final attempts = prefs.getInt(_keyOtpAttempts) ?? 0;
    return _maxOtpAttempts - attempts;
  }

  static Future<void> recordOtpAttempt(bool success) async {
    final prefs = await SharedPreferences.getInstance();
    if (success) {
      await prefs.remove(_keyOtpAttempts);
      await prefs.remove(_keyOtpLockoutUntil);
    } else {
      final attempts = (prefs.getInt(_keyOtpAttempts) ?? 0) + 1;
      await prefs.setInt(_keyOtpAttempts, attempts);
      if (attempts >= _maxOtpAttempts) {
        final lockoutUntil = DateTime.now().add(_lockoutDuration);
        await prefs.setString(_keyOtpLockoutUntil, lockoutUntil.toIso8601String());
      }
    }
  }

  static Future<Duration?> getLockoutRemaining() async {
    final prefs = await SharedPreferences.getInstance();
    final lockoutUntilStr = prefs.getString(_keyOtpLockoutUntil);
    if (lockoutUntilStr != null) {
      final lockoutUntil = DateTime.tryParse(lockoutUntilStr);
      if (lockoutUntil != null && DateTime.now().isBefore(lockoutUntil)) {
        return lockoutUntil.difference(DateTime.now());
      }
    }
    return null;
  }

  static Future<void> saveSession({
    required String token,
    required String phone,
    required int userId,
    Map<String, dynamic>? userData,
  }) async {
    await _secureStorage.write(key: _keyToken, value: token);
    await _secureStorage.write(key: _keyPhone, value: sanitizePhone(phone));
    await _secureStorage.write(key: _keyUserId, value: userId.toString());
    if (userData != null) {
      await _secureStorage.write(key: _keyUserData, value: jsonEncode(userData));
    }
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_keyIsOnline, true);
  }

  static Future<String?> getToken() async {
    return _secureStorage.read(key: _keyToken);
  }

  static Future<String?> getPhone() async {
    return _secureStorage.read(key: _keyPhone);
  }

  /// Returns the logged-in rider's ID, or null when there is no valid session.
  /// (Never fall back to a hard-coded ID — that would act as another account.)
  static Future<int?> getUserId() async {
    final idStr = await _secureStorage.read(key: _keyUserId);
    final id = int.tryParse(idStr ?? '');
    return (id != null && id > 0) ? id : null;
  }

  static Future<Map<String, dynamic>?> getUserData() async {
    final str = await _secureStorage.read(key: _keyUserData);
    if (str != null) {
      try {
        return jsonDecode(str) as Map<String, dynamic>;
      } catch (_) {}
    }
    return null;
  }

  static Future<bool> isOnline() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_keyIsOnline) ?? true;
  }

  static Future<void> setOnline(bool online) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_keyIsOnline, online);
  }

  static Future<bool> isLoggedIn() async {
    // A session is only valid with a real server-issued token and user id.
    final token = await getToken();
    final userId = await getUserId();
    return token != null &&
        token.isNotEmpty &&
        token != 'guest_session' &&
        userId != null;
  }

  static Future<void> clearSession() async {
    await _secureStorage.delete(key: _keyToken);
    await _secureStorage.delete(key: _keyPhone);
    await _secureStorage.delete(key: _keyUserId);
    await _secureStorage.delete(key: _keyUserData);
    await _secureStorage.delete(key: _keyDeviceHash);
    await _secureStorage.delete(key: _keySessionId);
    await _secureStorage.delete(key: _keyDeviceHashCreated);
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_keyIsOnline);
    await prefs.remove(_keyOtpAttempts);
    await prefs.remove(_keyOtpLockoutUntil);
  }

  static Future<Map<String, String>> getSecurityHeaders() async {
    final token = await getToken();
    final deviceHash = await getDeviceHash();
    final sessionId = await getSessionId();

    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Client-Type': 'flutter-app',
      'X-Device-Hash': deviceHash,
      'X-Session-Id': sessionId,
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }
}
