import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

/// Centralized Google Analytics (Firebase Analytics) wrapper.
///
/// Safely no-ops when Firebase is not initialized (such as headless widget tests).
class AnalyticsService {
  AnalyticsService._();
  static final AnalyticsService instance = AnalyticsService._();

  FirebaseAnalytics? _cachedAnalytics;

  FirebaseAnalytics? get _analytics {
    if (_cachedAnalytics != null) return _cachedAnalytics;
    try {
      if (Firebase.apps.isEmpty) return null;
      _cachedAnalytics = FirebaseAnalytics.instance;
      return _cachedAnalytics;
    } catch (e) {
      debugPrint('AnalyticsService init skipped: $e');
      return null;
    }
  }

  /// Navigator observer for automatic route screen_view tracking.
  NavigatorObserver get observer {
    final analytics = _analytics;
    if (analytics != null) {
      return FirebaseAnalyticsObserver(analytics: analytics);
    }
    return NavigatorObserver();
  }

  Future<void> logAppOpen() async {
    try {
      await _analytics?.logAppOpen();
    } catch (e) {
      debugPrint('Analytics logAppOpen error: $e');
    }
  }

  Future<void> setUserId(String? userId) async {
    try {
      await _analytics?.setUserId(id: userId);
    } catch (e) {
      debugPrint('Analytics setUserId error: $e');
    }
  }

  Future<void> logLogin({required String method}) async {
    try {
      await _analytics?.logLogin(loginMethod: method);
    } catch (e) {
      debugPrint('Analytics logLogin error: $e');
    }
  }

  Future<void> logScreenView({required String screenName}) async {
    try {
      await _analytics?.logScreenView(screenName: screenName);
    } catch (e) {
      debugPrint('Analytics logScreenView error: $e');
    }
  }

  Future<void> logOrderDelivered({required Object? orderId}) async {
    try {
      await _analytics?.logEvent(
        name: 'rider_order_delivered',
        parameters: {
          if (orderId != null) 'order_id': orderId.toString(),
        },
      );
    } catch (e) {
      debugPrint('Analytics logOrderDelivered error: $e');
    }
  }

  Future<void> logAdPromoEvent({
    required String event,
    required int adId,
    required String placement,
  }) async {
    try {
      await _analytics?.logEvent(
        name: 'swinzy_ad_$event',
        parameters: {
          'ad_id': adId,
          'placement': placement,
        },
      );
    } catch (e) {
      debugPrint('Analytics logAdPromoEvent error: $e');
    }
  }
}
