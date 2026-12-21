import 'dart:async';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../models/ad_models.dart';
import '../../services/ad_config_service.dart';
import '../../theme/app_theme.dart';

Future<void> _openPromoRedirect(CustomPromoAd promo, String placement) async {
  unawaited(AdConfigService.trackClick(adId: promo.id, placement: placement));
  final rawUrl = promo.redirectUrl.trim();
  if (rawUrl.isEmpty) return;

  final uri = Uri.tryParse(rawUrl);
  if (uri == null || !uri.hasScheme) return;

  try {
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched) {
      await launchUrl(uri, mode: LaunchMode.platformDefault);
    }
  } catch (e) {
    debugPrint('Custom promo URL launch failed: $e');
  }
}

class _PromoSourceBadge extends StatelessWidget {
  const _PromoSourceBadge();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: AppTheme.primaryLight,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: AppTheme.primary.withValues(alpha: 0.45)),
      ),
      child: Text(
        'SWINZY PROMO',
        style: AppTheme.lato(
          fontSize: 9,
          fontWeight: FontWeight.w800,
          color: AppTheme.primaryDark,
          letterSpacing: 0.5,
        ),
      ),
    );
  }
}

/// Bottom banner rendering a backend-managed custom Swinzy promotional item.
class CustomPromoBannerWidget extends StatefulWidget {
  final CustomPromoAd promo;
  final String placement;

  const CustomPromoBannerWidget({
    super.key,
    required this.promo,
    required this.placement,
  });

  @override
  State<CustomPromoBannerWidget> createState() => _CustomPromoBannerWidgetState();
}

class _CustomPromoBannerWidgetState extends State<CustomPromoBannerWidget> {
  @override
  void initState() {
    super.initState();
    _recordImpression();
  }

  @override
  void didUpdateWidget(covariant CustomPromoBannerWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.promo.id != widget.promo.id ||
        oldWidget.placement != widget.placement) {
      _recordImpression();
    }
  }

  void _recordImpression() {
    AdConfigService.trackImpression(
      adId: widget.promo.id,
      placement: widget.placement,
    );
  }

  @override
  Widget build(BuildContext context) {
    final promo = widget.promo;
    return Material(
      color: AppTheme.surface,
      child: InkWell(
        onTap: () => _openPromoRedirect(promo, widget.placement),
        child: Container(
          decoration: const BoxDecoration(
            color: AppTheme.surface,
            border: Border(top: BorderSide(color: AppTheme.border)),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            children: [
              _PromoThumbnail(imageUrl: promo.imageUrl, size: 42, radius: 10),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const _PromoSourceBadge(),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            promo.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppTheme.lato(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (promo.description.trim().isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        promo.description,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.lato(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w500,
                          color: AppTheme.textSecondary,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 7,
                ),
                decoration: BoxDecoration(
                  color: AppTheme.black,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  promo.ctaText.trim().isNotEmpty ? promo.ctaText : 'View',
                  style: AppTheme.lato(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Profile native-style card rendering a backend-managed custom Swinzy promo.
class CustomPromoCardWidget extends StatefulWidget {
  final CustomPromoAd promo;
  final String placement;

  const CustomPromoCardWidget({
    super.key,
    required this.promo,
    required this.placement,
  });

  @override
  State<CustomPromoCardWidget> createState() => _CustomPromoCardWidgetState();
}

class _CustomPromoCardWidgetState extends State<CustomPromoCardWidget> {
  @override
  void initState() {
    super.initState();
    _recordImpression();
  }

  @override
  void didUpdateWidget(covariant CustomPromoCardWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.promo.id != widget.promo.id ||
        oldWidget.placement != widget.placement) {
      _recordImpression();
    }
  }

  void _recordImpression() {
    AdConfigService.trackImpression(
      adId: widget.promo.id,
      placement: widget.placement,
    );
  }

  @override
  Widget build(BuildContext context) {
    final promo = widget.promo;
    final hasImage = promo.imageUrl.trim().isNotEmpty;

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.primary.withValues(alpha: 0.45)),
        boxShadow: [
          BoxShadow(
            color: AppTheme.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _openPromoRedirect(promo, widget.placement),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (hasImage)
              AspectRatio(
                aspectRatio: 16 / 7,
                child: Image.network(
                  promo.imageUrl,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      _PromoSourceBadge(),
                      Spacer(),
                      Icon(
                        Icons.open_in_new_rounded,
                        size: 16,
                        color: AppTheme.textSecondary,
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    promo.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: AppTheme.lato(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  if (promo.description.trim().isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      promo.description,
                      maxLines: 3,
                      overflow: TextOverflow.ellipsis,
                      style: AppTheme.lato(
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                        color: AppTheme.textSecondary,
                        height: 1.35,
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () => _openPromoRedirect(promo, widget.placement),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.primary,
                        foregroundColor: AppTheme.black,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: Text(
                        promo.ctaText.trim().isNotEmpty
                            ? promo.ctaText
                            : 'Explore Offer',
                        style: AppTheme.lato(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: AppTheme.black,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PromoThumbnail extends StatelessWidget {
  final String imageUrl;
  final double size;
  final double radius;

  const _PromoThumbnail({
    required this.imageUrl,
    required this.size,
    required this.radius,
  });

  @override
  Widget build(BuildContext context) {
    final trimmed = imageUrl.trim();
    if (trimmed.isEmpty) {
      return _fallback();
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: Image.network(
        trimmed,
        width: size,
        height: size,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) => _fallback(),
      ),
    );
  }

  Widget _fallback() {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: AppTheme.primaryLight,
        borderRadius: BorderRadius.circular(radius),
      ),
      child: const Icon(
        Icons.campaign_rounded,
        color: AppTheme.primaryDark,
        size: 22,
      ),
    );
  }
}
