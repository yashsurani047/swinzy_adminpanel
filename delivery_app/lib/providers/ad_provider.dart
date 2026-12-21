import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/ad_config.dart';
import '../models/ad_models.dart';
import '../services/ad_config_service.dart';
import '../services/admob_service.dart';
import 'rider_orders_provider.dart';

enum ResolvedAdSource { none, custom, admob }

class ResolvedAdSlot {
  final ResolvedAdSource source;
  final CustomPromoAd? promo;
  final String? admobUnitId;

  const ResolvedAdSlot({
    required this.source,
    this.promo,
    this.admobUnitId,
  });

  static const ResolvedAdSlot hidden = ResolvedAdSlot(
    source: ResolvedAdSource.none,
  );
}

class AdState {
  final RemoteAdsConfig remoteConfig;
  final bool canRequestAdMob;
  final Set<String> suppressionReasons;
  final bool isConfigLoaded;

  const AdState({
    this.remoteConfig = const RemoteAdsConfig(),
    this.canRequestAdMob = false,
    this.suppressionReasons = const {},
    this.isConfigLoaded = false,
  });

  bool get isSuppressed => suppressionReasons.isNotEmpty;

  AdState copyWith({
    RemoteAdsConfig? remoteConfig,
    bool? canRequestAdMob,
    Set<String>? suppressionReasons,
    bool? isConfigLoaded,
  }) {
    return AdState(
      remoteConfig: remoteConfig ?? this.remoteConfig,
      canRequestAdMob: canRequestAdMob ?? this.canRequestAdMob,
      suppressionReasons: suppressionReasons ?? this.suppressionReasons,
      isConfigLoaded: isConfigLoaded ?? this.isConfigLoaded,
    );
  }
}

class AdController extends Notifier<AdState> {
  @override
  AdState build() {
    unawaited(_init());
    return const AdState();
  }

  Future<void> _init() async {
    final results = await Future.wait([
      AdMobService.instance.initialize(),
      AdConfigService.fetchConfig(),
    ]);
    final canRequest = results[0] as bool;
    final config = results[1] as RemoteAdsConfig;
    state = state.copyWith(
      canRequestAdMob: canRequest,
      remoteConfig: config,
      isConfigLoaded: true,
    );
  }

  Future<void> refreshConfig() async {
    final bool canRequest = state.canRequestAdMob
        ? true
        : await AdMobService.instance.initialize();
    final config = await AdConfigService.fetchConfig();
    state = state.copyWith(
      canRequestAdMob: canRequest,
      remoteConfig: config,
      isConfigLoaded: true,
    );
  }

  void setSuppression(String reason, bool active) {
    final next = Set<String>.from(state.suppressionReasons);
    if (active) {
      next.add(reason);
    } else {
      next.remove(reason);
    }
    if (next.length != state.suppressionReasons.length ||
        !next.containsAll(state.suppressionReasons)) {
      state = state.copyWith(suppressionReasons: next);
    }
  }

  ResolvedAdSlot resolveSlot({
    required String placementKey,
    required bool hasActiveDeliveries,
    required bool isNative,
  }) {
    if (!AdConfig.isSupportedMobilePlatform ||
        hasActiveDeliveries ||
        state.isSuppressed) {
      return ResolvedAdSlot.hidden;
    }

    final placement = state.remoteConfig.placements[placementKey];
    if (placement != null && !placement.enabled) {
      return ResolvedAdSlot.hidden;
    }

    final mode = placement?.mode ?? AdPlacementMode.hybrid;
    final promo = state.remoteConfig.topPromoForPlacement(placementKey);

    if (mode == AdPlacementMode.custom) {
      if (promo == null) return ResolvedAdSlot.hidden;
      return ResolvedAdSlot(source: ResolvedAdSource.custom, promo: promo);
    }

    if (mode == AdPlacementMode.hybrid && promo != null) {
      return ResolvedAdSlot(source: ResolvedAdSource.custom, promo: promo);
    }

    if (!state.canRequestAdMob) {
      return ResolvedAdSlot.hidden;
    }

    final unitId = isNative
        ? AdMobService.instance.getNativeUnitId(placement)
        : AdMobService.instance.getBannerUnitId(placement);
    if (unitId.isEmpty) return ResolvedAdSlot.hidden;

    return ResolvedAdSlot(
      source: ResolvedAdSource.admob,
      admobUnitId: unitId,
    );
  }
}

final adControllerProvider = NotifierProvider<AdController, AdState>(() {
  return AdController();
});

final canShowRiderAdsProvider = Provider<bool>((ref) {
  final adState = ref.watch(adControllerProvider);
  final activeOrders = ref.watch(
    riderOrdersProvider.select((s) => s.activeOrders),
  );
  return AdConfig.isSupportedMobilePlatform &&
      activeOrders.isEmpty &&
      !adState.isSuppressed;
});
