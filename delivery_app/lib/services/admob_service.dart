import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';
import '../config/ad_config.dart';
import '../models/ad_models.dart';

/// Centralized Google AdMob + UMP Consent service.
class AdMobService {
  AdMobService._();
  static final AdMobService instance = AdMobService._();

  bool _isInitialized = false;
  bool _isInitializing = false;
  bool _canRequestAds = false;

  bool get isInitialized => _isInitialized;
  bool get canRequestAds => _canRequestAds;

  /// Requests Google UMP consent if required, then initializes MobileAds SDK.
  Future<bool> initialize() async {
    if (!AdConfig.isSupportedMobilePlatform) return false;
    if (_isInitialized) return _canRequestAds;
    if (_isInitializing) return _canRequestAds;

    _isInitializing = true;
    final completer = Completer<bool>();

    try {
      final params = ConsentRequestParameters();
      runZonedGuarded(
        () {
          ConsentInformation.instance.requestConsentInfoUpdate(
            params,
            () async {
              try {
                unawaited(
                  ConsentForm.loadAndShowConsentFormIfRequired((formError) async {
                    if (formError != null) {
                      debugPrint('UMP Consent form info: ${formError.message}');
                    }
                    final allowed = await ConsentInformation.instance.canRequestAds();
                    _canRequestAds = allowed;
                    if (allowed) {
                      await _initMobileAdsSdk();
                    }
                    if (!completer.isCompleted) {
                      completer.complete(_canRequestAds);
                    }
                  }),
                );
              } catch (e) {
                debugPrint('UMP form handling warning: $e');
                await _fallbackInitOnError(completer);
              }
            },
            (FormError error) async {
              debugPrint('UMP consent info update warning: ${error.message}');
              await _fallbackInitOnError(completer);
            },
          );
        },
        (error, stack) {
          if (error is MissingPluginException) {
            debugPrint(
              'AdMob UMP channel not available yet (full cold rebuild required): $error',
            );
          } else {
            debugPrint('AdMob UMP async error: $error');
          }
          _canRequestAds = false;
          if (!completer.isCompleted) completer.complete(false);
        },
      );

      // Guard against missing platform implementation in unit/widget tests.
      return await completer.future.timeout(
        const Duration(seconds: 6),
        onTimeout: () => _canRequestAds,
      );
    } catch (e) {
      debugPrint('AdMobService initialize skipped/error: $e');
      return false;
    } finally {
      _isInitializing = false;
    }
  }

  Future<void> _fallbackInitOnError(Completer<bool> completer) async {
    try {
      final allowed = await ConsentInformation.instance.canRequestAds();
      _canRequestAds = allowed;
      if (allowed) {
        await _initMobileAdsSdk();
      }
    } catch (_) {
      _canRequestAds = false;
    }
    if (!completer.isCompleted) completer.complete(_canRequestAds);
  }

  Future<void> _initMobileAdsSdk() async {
    if (_isInitialized) return;
    try {
      await MobileAds.instance.initialize();
      _isInitialized = true;
    } catch (e) {
      debugPrint('MobileAds.initialize error: $e');
    }
  }

  String getBannerUnitId(AdPlacementConfig? placement) {
    return AdConfig.resolveBannerUnitId(
      remoteAndroidId: placement?.admobAndroidUnitId,
      remoteIosId: placement?.admobIosUnitId,
    );
  }

  String getNativeUnitId(AdPlacementConfig? placement) {
    return AdConfig.resolveNativeUnitId(
      remoteAndroidId: placement?.admobAndroidUnitId,
      remoteIosId: placement?.admobIosUnitId,
    );
  }
}
