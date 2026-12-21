import 'package:delivery_app/config/ad_config.dart';
import 'package:delivery_app/models/ad_models.dart';
import 'package:delivery_app/providers/ad_provider.dart';
import 'package:delivery_app/widgets/ads/custom_promo_widgets.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

class _TestAdController extends AdController {
  final AdState initialState;

  _TestAdController(this.initialState);

  @override
  AdState build() => initialState;
}

void main() {
  group('RemoteAdsConfig', () {
    test('picks highest priority live promo and ignores expired/future promos', () {
      final now = DateTime.now().toUtc();
      final config = RemoteAdsConfig.fromJson({
        'placements': {
          'home_bottom_banner': {
            'placement_key': 'home_bottom_banner',
            'enabled': true,
            'mode': 'hybrid',
          },
        },
        'promotions': [
          {
            'id': 1,
            'placement_key': 'home_bottom_banner',
            'title': 'Expired Promo',
            'priority': 100,
            'is_active': true,
            'expires_at': now.subtract(const Duration(hours: 1)).toIso8601String(),
          },
          {
            'id': 2,
            'placement_key': 'all',
            'title': 'Lower Priority Live',
            'priority': 10,
            'is_active': true,
          },
          {
            'id': 3,
            'placement_key': 'home_bottom_banner',
            'title': 'Highest Priority Live',
            'priority': 50,
            'is_active': true,
            'start_at': now.subtract(const Duration(minutes: 5)).toIso8601String(),
            'expires_at': now.add(const Duration(days: 1)).toIso8601String(),
          },
        ],
      });

      final top = config.topPromoForPlacement(AdConfig.homeBottomBannerPlacement);
      expect(top, isNotNull);
      expect(top!.id, 3);
      expect(top.title, 'Highest Priority Live');
    });
  });

  group('AdController.resolveSlot', () {
    RemoteAdsConfig buildSampleConfig({
      bool bannerEnabled = true,
      String bannerMode = 'hybrid',
      bool includePromo = true,
    }) {
      return RemoteAdsConfig.fromJson({
        'placements': {
          'home_bottom_banner': {
            'placement_key': 'home_bottom_banner',
            'enabled': bannerEnabled,
            'mode': bannerMode,
          },
        },
        'promotions': includePromo
            ? [
                {
                  'id': 7,
                  'placement_key': 'home_bottom_banner',
                  'title': 'Weekend Bonus',
                  'description': 'Earn extra per order',
                  'cta_text': 'Details',
                  'priority': 20,
                  'is_active': true,
                },
              ]
            : [],
      });
    }

    test('hides ads when rider has active deliveries or OTP/navigation suppression', () {
      final container = ProviderContainer(
        overrides: [
          adControllerProvider.overrideWith(
            () => _TestAdController(
              AdState(
                remoteConfig: buildSampleConfig(),
                canRequestAdMob: true,
                isConfigLoaded: true,
              ),
            ),
          ),
        ],
      );
      addTearDown(container.dispose);

      final notifier = container.read(adControllerProvider.notifier);

      final activeDeliverySlot = notifier.resolveSlot(
        placementKey: AdConfig.homeBottomBannerPlacement,
        hasActiveDeliveries: true,
        isNative: false,
      );
      expect(activeDeliverySlot.source, ResolvedAdSource.none);

      final idleSlot = notifier.resolveSlot(
        placementKey: AdConfig.homeBottomBannerPlacement,
        hasActiveDeliveries: false,
        isNative: false,
      );
      expect(idleSlot.source, ResolvedAdSource.custom);

      notifier.setSuppression('otp_modal', true);
      final otpSlot = notifier.resolveSlot(
        placementKey: AdConfig.homeBottomBannerPlacement,
        hasActiveDeliveries: false,
        isNative: false,
      );
      expect(otpSlot.source, ResolvedAdSource.none);

      notifier.setSuppression('otp_modal', false);
      notifier.setSuppression('navigation', true);
      final navSlot = notifier.resolveSlot(
        placementKey: AdConfig.homeBottomBannerPlacement,
        hasActiveDeliveries: false,
        isNative: false,
      );
      expect(navSlot.source, ResolvedAdSource.none);
    });

    test('respects remote disable flag and hybrid/admob fallback rules', () {
      final disabledContainer = ProviderContainer(
        overrides: [
          adControllerProvider.overrideWith(
            () => _TestAdController(
              AdState(
                remoteConfig: buildSampleConfig(bannerEnabled: false),
                canRequestAdMob: true,
                isConfigLoaded: true,
              ),
            ),
          ),
        ],
      );
      addTearDown(disabledContainer.dispose);

      expect(
        disabledContainer
            .read(adControllerProvider.notifier)
            .resolveSlot(
              placementKey: AdConfig.homeBottomBannerPlacement,
              hasActiveDeliveries: false,
              isNative: false,
            )
            .source,
        ResolvedAdSource.none,
      );

      debugDefaultTargetPlatformOverride = TargetPlatform.android;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      final admobOnlyContainer = ProviderContainer(
        overrides: [
          adControllerProvider.overrideWith(
            () => _TestAdController(
              AdState(
                remoteConfig: buildSampleConfig(bannerMode: 'admob'),
                canRequestAdMob: true,
                isConfigLoaded: true,
              ),
            ),
          ),
        ],
      );
      addTearDown(admobOnlyContainer.dispose);

      final admobSlot = admobOnlyContainer
          .read(adControllerProvider.notifier)
          .resolveSlot(
            placementKey: AdConfig.homeBottomBannerPlacement,
            hasActiveDeliveries: false,
            isNative: false,
          );
      expect(admobSlot.source, ResolvedAdSource.admob);
      expect(admobSlot.admobUnitId, isNotEmpty);
    });
  });

  group('Bottom banner Scaffold layout', () {
    testWidgets('banner does not expand over Scaffold body', (tester) async {
      await tester.binding.setSurfaceSize(const Size(390, 844));
      addTearDown(() => tester.binding.setSurfaceSize(null));

      const promo = CustomPromoAd(
        id: 42,
        placementKey: AdConfig.homeBottomBannerPlacement,
        title: 'Weekend Bonus',
        description: 'Extra payout per order',
        imageUrl: '',
        ctaText: 'View',
        redirectUrl: '',
        priority: 10,
        isActive: true,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            appBar: AppBar(title: const Text('Swinzy Home')),
            body: const Center(child: Text('Rider Body Content')),
            bottomNavigationBar: Container(
              width: double.infinity,
              color: Colors.white,
              child: const SafeArea(
                top: false,
                child: CustomPromoBannerWidget(
                  promo: promo,
                  placement: AdConfig.homeBottomBannerPlacement,
                ),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Swinzy Home'), findsOneWidget);
      expect(find.text('Rider Body Content'), findsOneWidget);
      expect(find.text('Weekend Bonus'), findsOneWidget);

      final bannerBox = tester.renderObject<RenderBox>(
        find.byType(CustomPromoBannerWidget),
      );
      expect(bannerBox.size.height, lessThan(120));
      expect(
        tester.getTopLeft(find.byType(CustomPromoBannerWidget)).dy,
        greaterThan(700),
      );
    });
  });
}
