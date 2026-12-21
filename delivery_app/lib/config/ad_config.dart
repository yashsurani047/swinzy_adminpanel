import 'package:flutter/foundation.dart';

/// Centralized AdMob placement keys and platform-specific Ad Unit IDs.
///
/// In debug builds (`kDebugMode`) or when production IDs are not configured,
/// official Google test ad unit IDs are used automatically.
class AdConfig {
  static const String appTarget = 'delivery_app';

  // Placement keys matching Django AdPlacement.placement_key
  static const String homeBottomBannerPlacement = 'home_bottom_banner';
  static const String profileNativeCardPlacement = 'profile_native_card';

  // Official Google Mobile Ads Test Unit IDs
  static const String _androidTestBannerUnitId =
      'ca-app-pub-3940256099942544/9214589741';
  static const String _iosTestBannerUnitId =
      'ca-app-pub-3940256099942544/2435281174';
  static const String _androidTestNativeUnitId =
      'ca-app-pub-3940256099942544/2247696110';
  static const String _iosTestNativeUnitId =
      'ca-app-pub-3940256099942544/3986624511';

  // Production Ad Unit IDs (override at build time via --dart-define or replace here)
  static const String _androidProdBannerUnitId = String.fromEnvironment(
    'ADMOB_ANDROID_BANNER_UNIT_ID',
    defaultValue: 'ca-app-pub-4813658397097691/1823758997',
  );
  static const String _iosProdBannerUnitId = String.fromEnvironment(
    'ADMOB_IOS_BANNER_UNIT_ID',
    defaultValue: '',
  );
  static const String _androidProdNativeUnitId = String.fromEnvironment(
    'ADMOB_ANDROID_NATIVE_UNIT_ID',
    defaultValue: 'ca-app-pub-4813658397097691/7444760494',
  );
  static const String _iosProdNativeUnitId = String.fromEnvironment(
    'ADMOB_IOS_NATIVE_UNIT_ID',
    defaultValue: '',
  );

  static bool get isSupportedMobilePlatform =>
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.android ||
          defaultTargetPlatform == TargetPlatform.iOS);

  static String resolveBannerUnitId({
    String? remoteAndroidId,
    String? remoteIosId,
  }) {
    return _resolveUnitId(
      androidTestId: _androidTestBannerUnitId,
      iosTestId: _iosTestBannerUnitId,
      androidProdId: _androidProdBannerUnitId,
      iosProdId: _iosProdBannerUnitId,
      remoteAndroidId: remoteAndroidId,
      remoteIosId: remoteIosId,
    );
  }

  static String resolveNativeUnitId({
    String? remoteAndroidId,
    String? remoteIosId,
  }) {
    return _resolveUnitId(
      androidTestId: _androidTestNativeUnitId,
      iosTestId: _iosTestNativeUnitId,
      androidProdId: _androidProdNativeUnitId,
      iosProdId: _iosProdNativeUnitId,
      remoteAndroidId: remoteAndroidId,
      remoteIosId: remoteIosId,
    );
  }

  static String _resolveUnitId({
    required String androidTestId,
    required String iosTestId,
    required String androidProdId,
    required String iosProdId,
    String? remoteAndroidId,
    String? remoteIosId,
  }) {
    if (!isSupportedMobilePlatform) return '';

    final isAndroid = defaultTargetPlatform == TargetPlatform.android;
    final testId = isAndroid ? androidTestId : iosTestId;
    if (kDebugMode) return testId;

    final remoteId = (isAndroid ? remoteAndroidId : remoteIosId)?.trim() ?? '';
    if (remoteId.isNotEmpty) return remoteId;

    final prodId = isAndroid ? androidProdId : iosProdId;
    if (prodId.isNotEmpty) return prodId;

    return testId;
  }
}
