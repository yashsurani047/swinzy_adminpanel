import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

import '../../config/ad_config.dart';
import '../../providers/ad_provider.dart';
import '../../providers/rider_orders_provider.dart';
import '../../theme/app_theme.dart';
import 'custom_promo_widgets.dart';

/// Anchored adaptive bottom banner slot for RiderHomeScreen.
///
/// Automatically resolves between backend-managed custom promos and Google AdMob
/// adaptive banners, respects SafeArea, handles orientation changes, and
/// collapses cleanly when hidden, suppressed, or unavailable.
class AnchoredAdaptiveBannerSlot extends ConsumerStatefulWidget {
  const AnchoredAdaptiveBannerSlot({super.key});

  @override
  ConsumerState<AnchoredAdaptiveBannerSlot> createState() =>
      _AnchoredAdaptiveBannerSlotState();
}

class _AnchoredAdaptiveBannerSlotState
    extends ConsumerState<AnchoredAdaptiveBannerSlot>
    with WidgetsBindingObserver {
  BannerAd? _bannerAd;
  AdSize? _bannerSize;
  String? _loadedUnitId;
  int? _lastWidthPx;
  bool _isLoaded = false;
  bool _isLoading = false;
  bool _hasFailed = false;
  bool _isDisposed = false;
  Orientation? _lastOrientation;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _lastOrientation ??= MediaQuery.orientationOf(context);
  }

  @override
  void didChangeMetrics() {
    super.didChangeMetrics();
    if (!mounted || _isDisposed) return;
    final nextOrientation = MediaQuery.orientationOf(context);
    if (_lastOrientation != nextOrientation) {
      _lastOrientation = nextOrientation;
      _disposeBanner();
      if (mounted) {
        setState(() {});
      }
    }
  }

  @override
  void dispose() {
    _isDisposed = true;
    WidgetsBinding.instance.removeObserver(this);
    _disposeBanner();
    super.dispose();
  }

  void _disposeBanner() {
    _bannerAd?.dispose();
    _bannerAd = null;
    _bannerSize = null;
    _loadedUnitId = null;
    _lastWidthPx = null;
    _isLoaded = false;
    _isLoading = false;
    _hasFailed = false;
  }

  Future<void> _ensureBannerLoaded(String unitId, int widthPx) async {
    if (_isDisposed || !mounted || widthPx <= 0 || unitId.isEmpty) return;

    final sameTarget = _loadedUnitId == unitId && _lastWidthPx == widthPx;
    if (sameTarget && (_isLoading || _isLoaded || _hasFailed)) {
      return;
    }

    _disposeBanner();
    _isLoading = true;
    _loadedUnitId = unitId;
    _lastWidthPx = widthPx;

    try {
      final adaptiveSize =
          await AdSize.getLargeAnchoredAdaptiveBannerAdSize(widthPx);

      if (_isDisposed || !mounted || adaptiveSize == null) {
        _isLoading = false;
        _hasFailed = adaptiveSize == null;
        return;
      }

      late final BannerAd ad;
      ad = BannerAd(
        adUnitId: unitId,
        size: adaptiveSize,
        request: const AdRequest(),
        listener: BannerAdListener(
          onAdLoaded: (loadedAd) {
            if (_isDisposed || !mounted || _loadedUnitId != unitId) {
              loadedAd.dispose();
              return;
            }
            setState(() {
              _bannerAd = loadedAd as BannerAd;
              _bannerSize = adaptiveSize;
              _isLoaded = true;
              _isLoading = false;
              _hasFailed = false;
            });
          },
          onAdFailedToLoad: (failedAd, error) {
            debugPrint('AnchoredAdaptiveBanner failed: ${error.message}');
            failedAd.dispose();
            if (_isDisposed || !mounted) return;
            setState(() {
              _bannerAd = null;
              _bannerSize = null;
              _isLoaded = false;
              _isLoading = false;
              _hasFailed = true;
            });
          },
        ),
      );

      _bannerAd = ad;
      await ad.load();
    } catch (e) {
      debugPrint('AnchoredAdaptiveBanner exception: $e');
      if (!_isDisposed && mounted) {
        setState(() {
          _bannerAd?.dispose();
          _bannerAd = null;
          _bannerSize = null;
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
          placementKey: AdConfig.homeBottomBannerPlacement,
          hasActiveDeliveries: hasActiveDeliveries,
          isNative: false,
        );

    if (slot.source == ResolvedAdSource.none) {
      if (_bannerAd != null || _isLoaded || _isLoading || _hasFailed) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted || _isDisposed) return;
          setState(_disposeBanner);
        });
      }
      return const SizedBox.shrink();
    }

    if (slot.source == ResolvedAdSource.custom && slot.promo != null) {
      if (_bannerAd != null || _isLoaded || _isLoading || _hasFailed) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted || _isDisposed) return;
          setState(_disposeBanner);
        });
      }
      return Container(
        width: double.infinity,
        color: AppTheme.surface,
        child: SafeArea(
          top: false,
          child: CustomPromoBannerWidget(
            promo: slot.promo!,
            placement: AdConfig.homeBottomBannerPlacement,
          ),
        ),
      );
    }

    final unitId = slot.admobUnitId ?? '';
    final widthPx = MediaQuery.sizeOf(context).width.truncate();
    final needsLoad =
        unitId.isNotEmpty &&
        widthPx > 0 &&
        !_isLoading &&
        ((_loadedUnitId != unitId || _lastWidthPx != widthPx) ||
            (!_isLoaded && !_hasFailed));

    if (needsLoad) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        unawaited(_ensureBannerLoaded(unitId, widthPx));
      });
    }

    if (!_isLoaded || _bannerAd == null || _bannerSize == null) {
      return const SizedBox.shrink();
    }

    final bannerWidth = _bannerSize!.width.toDouble();
    final bannerHeight = _bannerSize!.height.toDouble();

    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: AppTheme.surface,
        border: Border(top: BorderSide(color: AppTheme.border)),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: bannerHeight,
          child: Center(
            child: SizedBox(
              width: bannerWidth,
              height: bannerHeight,
              child: AdWidget(ad: _bannerAd!),
            ),
          ),
        ),
      ),
    );
  }
}
