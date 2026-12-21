enum AdPlacementMode {
  hybrid,
  admob,
  custom;

  static AdPlacementMode fromString(String? raw) {
    switch ((raw ?? '').trim().toLowerCase()) {
      case 'admob':
        return AdPlacementMode.admob;
      case 'custom':
        return AdPlacementMode.custom;
      default:
        return AdPlacementMode.hybrid;
    }
  }
}

class AdPlacementConfig {
  final String placementKey;
  final bool enabled;
  final AdPlacementMode mode;
  final String admobAndroidUnitId;
  final String admobIosUnitId;

  const AdPlacementConfig({
    required this.placementKey,
    required this.enabled,
    required this.mode,
    this.admobAndroidUnitId = '',
    this.admobIosUnitId = '',
  });

  factory AdPlacementConfig.fromJson(Map<String, dynamic> json) {
    return AdPlacementConfig(
      placementKey: (json['placement_key'] ?? '').toString(),
      enabled: json['enabled'] != false,
      mode: AdPlacementMode.fromString(json['mode']?.toString()),
      admobAndroidUnitId: (json['admob_android_unit_id'] ?? '').toString(),
      admobIosUnitId: (json['admob_ios_unit_id'] ?? '').toString(),
    );
  }
}

class CustomPromoAd {
  final int id;
  final String placementKey;
  final String title;
  final String description;
  final String imageUrl;
  final String ctaText;
  final String redirectUrl;
  final int priority;
  final bool isActive;
  final DateTime? startAt;
  final DateTime? expiresAt;

  const CustomPromoAd({
    required this.id,
    required this.placementKey,
    required this.title,
    required this.description,
    required this.imageUrl,
    required this.ctaText,
    required this.redirectUrl,
    required this.priority,
    required this.isActive,
    this.startAt,
    this.expiresAt,
  });

  factory CustomPromoAd.fromJson(Map<String, dynamic> json) {
    DateTime? parseDate(dynamic raw) {
      if (raw == null) return null;
      return DateTime.tryParse(raw.toString())?.toUtc();
    }

    return CustomPromoAd(
      id: int.tryParse((json['id'] ?? '0').toString()) ?? 0,
      placementKey: (json['placement_key'] ?? 'all').toString(),
      title: (json['title'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      imageUrl: (json['image_url'] ?? '').toString(),
      ctaText: (json['cta_text'] ?? 'Learn More').toString(),
      redirectUrl: (json['redirect_url'] ?? '').toString(),
      priority: int.tryParse((json['priority'] ?? '0').toString()) ?? 0,
      isActive: json['is_active'] != false,
      startAt: parseDate(json['start_at']),
      expiresAt: parseDate(json['expires_at']),
    );
  }

  bool isCurrentlyLive([DateTime? nowUtc]) {
    if (!isActive || id <= 0 || title.trim().isEmpty) return false;
    final current = nowUtc ?? DateTime.now().toUtc();
    if (startAt != null && startAt!.isAfter(current)) return false;
    if (expiresAt != null && expiresAt!.isBefore(current)) return false;
    return true;
  }

  bool matchesPlacement(String targetPlacement) {
    return placementKey == targetPlacement || placementKey == 'all';
  }
}

class RemoteAdsConfig {
  final Map<String, AdPlacementConfig> placements;
  final List<CustomPromoAd> promotions;

  const RemoteAdsConfig({
    this.placements = const {},
    this.promotions = const [],
  });

  factory RemoteAdsConfig.fromJson(Map<String, dynamic> json) {
    final rawPlacements = json['placements'];
    final Map<String, AdPlacementConfig> parsedPlacements = {};
    if (rawPlacements is Map) {
      rawPlacements.forEach((key, value) {
        if (value is Map) {
          parsedPlacements[key.toString()] = AdPlacementConfig.fromJson(
            Map<String, dynamic>.from(value),
          );
        }
      });
    }

    final rawPromos = json['promotions'];
    final List<CustomPromoAd> parsedPromos = [];
    if (rawPromos is List) {
      for (final item in rawPromos) {
        if (item is Map) {
          parsedPromos.add(
            CustomPromoAd.fromJson(Map<String, dynamic>.from(item)),
          );
        }
      }
      parsedPromos.sort((a, b) => b.priority.compareTo(a.priority));
    }

    return RemoteAdsConfig(
      placements: parsedPlacements,
      promotions: parsedPromos,
    );
  }

  CustomPromoAd? topPromoForPlacement(String placementKey) {
    final now = DateTime.now().toUtc();
    for (final promo in promotions) {
      if (promo.matchesPlacement(placementKey) && promo.isCurrentlyLive(now)) {
        return promo;
      }
    }
    return null;
  }
}
