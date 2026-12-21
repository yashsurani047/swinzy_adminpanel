import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

import '../../config/ad_config.dart';
import '../../providers/ad_provider.dart';
import '../../providers/rider_orders_provider.dart';
import '../../theme/app_theme.dart';
import 'custom_promo_widgets.dart';

/// Native advertisement card for the Profile view in RiderHomeScreen.
///
/// Displays a clearly distinguishable custom Swinzy promo card or a Google AdMob
/// Native template card, collapsing cleanly if hidden, suppressed, or failed.
class NativeSponsoredAdCard extends ConsumerStatefulWidget {
  const NativeSponsoredAdCard({super.key});

  @override
  ConsumerState<NativeSponsoredAdCard> createState() =>
      _NativeSponsoredAdCardState();
}

class _NativeSponsoredAdCardState extends ConsumerState<NativeSponsoredAdCard> {
  NativeAd? _nativeAd;
  String? _loadedUnitId;
  bool _isLoaded = false;
  bool _isLoading = false;
  bool _hasFailed = false;
  bool _isDisposed = false;

  @override
  void dispose() {
    _isDisposed = true;
    _disposeNativeAd();
    super.dispose();
  }

  void _disposeNativeAd() {
    _nativeAd?.dispose();
    _nativeAd = null;
    _loadedUnitId = null;
    _isLoaded = false;
    _isLoading = false;
    _hasFailed = false;
  }

  Future<void> _ensureNativeAdLoaded(String unitId) async {
    if (_isDisposed || !mounted || unitId.isEmpty) return;
    if ((_isLoading || _isLoaded || _hasFailed) && _loadedUnitId == unitId) {
      return;
    }

    _disposeNativeAd();
    _isLoading = true;
    _loadedUnitId = unitId;

    try {
      final ad = NativeAd(
        adUnitId: unitId,
        request: const AdRequest(),
        nativeTemplateStyle: NativeTemplateStyle(
          templateType: TemplateType.medium,
          mainBackgroundColor: AppTheme.surface,
          cornerRadius: 14.0,
          callToActionTextStyle: NativeTemplateTextStyle(
            textColor: AppTheme.black,
            backgroundColor: AppTheme.primary,
            style: NativeTemplateFontStyle.bold,
            size: 14.0,
          ),
          primaryTextStyle: NativeTemplateTextStyle(
            textColor: AppTheme.textPrimary,
            backgroundColor: AppTheme.surface,
            style: NativeTemplateFontStyle.bold,
            size: 15.0,
          ),
          secondaryTextStyle: NativeTemplateTextStyle(
            textColor: AppTheme.textSecondary,
            backgroundColor: AppTheme.surface,
            style: NativeTemplateFontStyle.normal,
            size: 13.0,
          ),
          tertiaryTextStyle: NativeTemplateTextStyle(
            textColor: AppTheme.textSecondary,
            backgroundColor: AppTheme.surface,
            style: NativeTemplateFontStyle.normal,
            size: 12.0,
          ),
        ),
        listener: NativeAdListener(
          onAdLoaded: (loadedAd) {
            if (_isDisposed || !mounted || _loadedUnitId != unitId) {
              loadedAd.dispose();
              return;
            }
            setState(() {
              _nativeAd = loadedAd as NativeAd;
              _isLoaded = true;
              _isLoading = false;
              _hasFailed = false;
            });
          },
          onAdFailedToLoad: (failedAd, error) {
            debugPrint('NativeSponsoredAdCard failed: ${error.message}');
            failedAd.dispose();
            if (_isDisposed || !mounted) return;
            setState(() {
              _nativeAd = null;
              _isLoaded = false;
              _isLoading = false;
              _hasFailed = true;
            });
          },
        ),
      );

      _nativeAd = ad;
      await ad.load();
    } catch (e) {
      debugPrint('NativeSponsoredAdCard exception: $e');
      if (!_isDisposed && mounted) {
        setState(() {
          _nativeAd?.dispose();
          _nativeAd = null;
          _isLoaded = false;
          _isLoading = false;
          _hasFailed = true;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(adControllerProvider);
    final hasActiveDeliveries = ref.watch(
      riderOrdersProvider.select((s) => s.activeOrders.isNotEmpty),
    );

    final slot = ref
        .read(adControllerProvider.notifier)
        .resolveSlot(
          placementKey: AdConfig.profileNativeCardPlacement,
          hasActiveDeliveries: hasActiveDeliveries,
          isNative: true,
        );

    if (slot.source == ResolvedAdSource.none) {
      if (_nativeAd != null || _isLoaded || _isLoading || _hasFailed) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted || _isDisposed) return;
          setState(_disposeNativeAd);
        });
      }
      return const SizedBox.shrink();
    }

    if (slot.source == ResolvedAdSource.custom && slot.promo != null) {
      if (_nativeAd != null || _isLoaded || _isLoading || _hasFailed) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted || _isDisposed) return;
          setState(_disposeNativeAd);
        });
      }
      return CustomPromoCardWidget(
        promo: slot.promo!,
        placement: AdConfig.profileNativeCardPlacement,
      );
    }

    final unitId = slot.admobUnitId ?? '';
    final needsLoad =
        unitId.isNotEmpty &&
        !_isLoading &&
        (_loadedUnitId != unitId || (!_isLoaded && !_hasFailed));
    if (needsLoad) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        unawaited(_ensureNativeAdLoaded(unitId));
      });
    }

    if (!_isLoaded || _nativeAd == null) {
      return const SizedBox.shrink();
    }

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: const BoxDecoration(
              color: AppTheme.background,
              border: Border(bottom: BorderSide(color: AppTheme.border)),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: AppTheme.border,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    'SPONSORED AD',
                    style: AppTheme.lato(
                      fontSize: 9,
                      fontWeight: FontWeight.w800,
                      color: AppTheme.textSecondary,
                      letterSpacing: 0.4,
                    ),
                  ),
                ),
                const Spacer(),
                Text(
                  'Google AdMob',
                  style: AppTheme.lato(
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                    color: AppTheme.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          SizedBox(
            height: 340,
            width: double.infinity,
            child: AdWidget(ad: _nativeAd!),
          ),
        ],
      ),
    );
  }
}
