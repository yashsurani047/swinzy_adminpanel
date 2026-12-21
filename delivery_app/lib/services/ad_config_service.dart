import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../config/ad_config.dart';
import '../config/api_config.dart';
import '../models/ad_models.dart';
import 'analytics_service.dart';
import 'session_service.dart';

/// Fetches remote placement configuration + custom promos from Django,
/// caches the latest config locally, and reports impression/click events.
class AdConfigService {
  static const String _cacheKey = 'cached_ads_config_${AdConfig.appTarget}';
  static final Set<String> _sessionTrackedImpressions = <String>{};

  static Future<RemoteAdsConfig> fetchConfig() async {
    try {
      final headers = await SessionService.getSecurityHeaders();
      final uri = Uri.parse(
        '${ApiConfig.adsConfig}?app=${AdConfig.appTarget}',
      );
      final res = await http
          .get(uri, headers: headers)
          .timeout(const Duration(seconds: 8));

      if (res.statusCode >= 200 && res.statusCode < 300) {
        final decoded = jsonDecode(res.body);
        if (decoded is Map && decoded['data'] is Map) {
          final dataMap = Map<String, dynamic>.from(decoded['data'] as Map);
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString(_cacheKey, jsonEncode(dataMap));
          return RemoteAdsConfig.fromJson(dataMap);
        }
      } else {
        debugPrint('AdConfigService fetch failed: ${res.statusCode}');
      }
    } catch (e) {
      debugPrint('AdConfigService fetch warning (falling back to cache): $e');
    }

    return _loadCachedConfig();
  }

  static Future<RemoteAdsConfig> _loadCachedConfig() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_cacheKey);
      if (raw != null && raw.isNotEmpty) {
        final decoded = jsonDecode(raw);
        if (decoded is Map) {
          return RemoteAdsConfig.fromJson(Map<String, dynamic>.from(decoded));
        }
      }
    } catch (e) {
      debugPrint('AdConfigService cache read error: $e');
    }
    return const RemoteAdsConfig();
  }

  static Future<void> trackImpression({
    required int adId,
    required String placement,
  }) async {
    final dedupKey = '$placement:$adId';
    if (_sessionTrackedImpressions.contains(dedupKey)) return;
    _sessionTrackedImpressions.add(dedupKey);
    unawaited(
      AnalyticsService.instance.logAdPromoEvent(
        event: 'impression',
        adId: adId,
        placement: placement,
      ),
    );
    await _postTrackingEvent(
      adId: adId,
      event: 'impression',
      placement: placement,
    );
  }

  static Future<void> trackClick({
    required int adId,
    required String placement,
  }) async {
    unawaited(
      AnalyticsService.instance.logAdPromoEvent(
        event: 'click',
        adId: adId,
        placement: placement,
      ),
    );
    await _postTrackingEvent(
      adId: adId,
      event: 'click',
      placement: placement,
    );
  }

  static Future<void> _postTrackingEvent({
    required int adId,
    required String event,
    required String placement,
  }) async {
    try {
      final headers = await SessionService.getSecurityHeaders();
      await http
          .post(
            Uri.parse(ApiConfig.adsTrack),
            headers: headers,
            body: jsonEncode({
              'ad_id': adId,
              'event': event,
              'placement': placement,
              'app': AdConfig.appTarget,
            }),
          )
          .timeout(const Duration(seconds: 6));
    } catch (e) {
      debugPrint('AdConfigService track ($event) warning: $e');
    }
  }
}
