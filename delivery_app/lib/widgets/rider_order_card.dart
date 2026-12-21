import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../providers/ad_provider.dart';
import '../providers/rider_orders_provider.dart';
import '../screens/rider_chat_screen.dart';
import '../services/analytics_service.dart';
import '../theme/app_theme.dart';
import 'custom_toast.dart';
import 'delivery_otp_modal.dart';

class RiderOrderCard extends ConsumerWidget {
  final int stopNumber;
  final Map<String, dynamic> order;
  final double? distanceKm;
  final bool isCompleted;

  const RiderOrderCard({
    super.key,
    required this.stopNumber,
    required this.order,
    this.distanceKm,
    this.isCompleted = false,
  });

  int? get _orderId =>
      int.tryParse((order['order_id'] ?? order['id'])?.toString() ?? '');

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final customerName =
        order['user_name'] ??
        order['customer_name'] ??
        (order['user'] is Map ? order['user']['name'] : null) ??
        'Customer';

    final phone =
        (order['user_phone'] ??
                order['phone'] ??
                (order['delivery_address'] is Map
                    ? order['delivery_address']['phone']
                    : null) ??
                '')
            .toString();

    final addressStr = _formatAddress(order);
    final landmarkStr = _extractLandmark(order);

    final isSubscription =
        order['is_subscription'] == true ||
        (order['subscription_days'] != null) ||
        (order['plan_name'] != null);

    final diet =
        (order['dietary_category'] ??
                order['dietary'] ??
                order['dietaryCategory'] ??
                order['diet_type'] ??
                'regular')
            .toString()
            .toLowerCase();

    final mealType = (order['meal_type'] ?? 'Lunch').toString();
    final itemsSummary =
        (order['plan_name'] ??
                order['item_name'] ??
                order['menu_name'] ??
                'Swinzy Meal')
            .toString();

    return Container(
      decoration: BoxDecoration(
        color: isCompleted ? const Color(0xFFF8FAFC) : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: const Color(0xFFE2E8F0),
          width: 1.1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      padding: const EdgeInsets.all(15),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // ── 1. Header: Stop # + Distance + Amount ──
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: isCompleted
                        ? [const Color(0xFF27272A), const Color(0xFF18181B)]
                        : [const Color(0xFFFFB800), const Color(0xFFF59E0B)],
                  ),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  isCompleted
                      ? 'DELIVERED'
                      : (stopNumber > 0
                            ? 'STOP #$stopNumber'
                            : "ORDER #${order['id'] ?? ''}"),
                  style: TextStyle(
                    color: isCompleted ? Colors.white : Colors.black,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              if (distanceKm != null && distanceKm! < 9000 && !isCompleted)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.near_me_rounded,
                        size: 11,
                        color: Color(0xFFD97706),
                      ),
                      const SizedBox(width: 3),
                      Text(
                        '${distanceKm!.toStringAsFixed(1)} km away',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF92400E),
                        ),
                      ),
                    ],
                  ),
                ),
              const Spacer(),
              Text(
                "₹${order['total_amount'] ?? '0'}",
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  color: isCompleted
                      ? const Color(0xFF64748B)
                      : AppTheme.textPrimary,
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),

          // ── 2. Customer Name & Address ──
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      customerName,
                      style: AppTheme.lato(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      addressStr,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTheme.lato(
                        fontSize: 12.5,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                    if (landmarkStr.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          const Icon(
                            Icons.place_rounded,
                            size: 12,
                            color: Color(0xFFD97706),
                          ),
                          const SizedBox(width: 3),
                          Flexible(
                            child: Text(
                              'Near $landmarkStr',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFFD97706),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 8),

              // Action buttons (Call & Google Maps Navigation)
              Row(
                children: [
                  if (!isCompleted && _orderId != null) ...[
                    IconButton.filledTonal(
                      onPressed: () => Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => RiderChatScreen(
                            orderId: _orderId!,
                            partnerName: customerName.toString(),
                            partnerPhone: phone,
                          ),
                        ),
                      ),
                      icon: const Icon(
                        Icons.chat_bubble_outline_rounded,
                        size: 18,
                      ),
                      style: IconButton.styleFrom(
                        backgroundColor: const Color(0xFFECFDF5),
                        foregroundColor: const Color(0xFF047857),
                        padding: const EdgeInsets.all(9),
                      ),
                      tooltip: 'Chat with Customer',
                    ),
                    const SizedBox(width: 6),
                  ],
                  if (phone.isNotEmpty)
                    IconButton.filledTonal(
                      onPressed: () => _callCustomer(context, phone),
                      icon: const Icon(Icons.phone_rounded, size: 18),
                      style: IconButton.styleFrom(
                        backgroundColor: const Color(0xFFF1F5F9),
                        foregroundColor: const Color(0xFF111827),
                        padding: const EdgeInsets.all(9),
                      ),
                      tooltip: 'Call Customer',
                    ),
                  const SizedBox(width: 6),
                  IconButton.filledTonal(
                    onPressed: () => _openNavigation(context, ref, order),
                    icon: const Icon(Icons.directions_rounded, size: 19),
                    style: IconButton.styleFrom(
                      backgroundColor: const Color(0xFFFEF3C7),
                      foregroundColor: const Color(0xFFB45309),
                      padding: const EdgeInsets.all(9),
                    ),
                    tooltip: 'Navigate with Google Maps',
                  ),
                ],
              ),
            ],
          ),

          const SizedBox(height: 12),

          // ── 3. Meal Items & Diet Tag ──
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                _buildDietBadge(diet),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '$itemsSummary • $mealType',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF334155),
                    ),
                  ),
                ),
                if (isSubscription)
                  () {
                    int totalDays =
                        int.tryParse(order['total_days']?.toString() ?? '') ??
                        1;
                    if (totalDays <= 1) {
                      final match = RegExp(
                        r'(\d+)\s*Days?\s*Plan',
                        caseSensitive: false,
                      ).firstMatch(order['plan_name']?.toString() ?? '');
                      if (match != null) {
                        totalDays =
                            int.tryParse(match.group(1) ?? '1') ?? totalDays;
                      }
                    }
                    final int usedDays =
                        int.tryParse(
                          order['used_days']?.toString() ??
                              order['meals_delivered']?.toString() ??
                              '0',
                        ) ??
                        0;
                    final int currentDay =
                        int.tryParse(order['day_number']?.toString() ?? '') ??
                        (usedDays + 1);
                    final int remDays =
                        int.tryParse(
                          order['remaining_days']?.toString() ?? '',
                        ) ??
                        (totalDays - usedDays);
                    return Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 2.5,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEF3C7),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(color: const Color(0xFFFDE68A)),
                      ),
                      child: Text(
                        "DAY $currentDay/$totalDays (${remDays}D LEFT) • Total: ₹${order['total_amount'] ?? '0'}",
                        style: const TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF92400E),
                        ),
                      ),
                    );
                  }(),
              ],
            ),
          ),

          // Note if present
          if (order['delivery_instructions'] != null &&
              order['delivery_instructions'].toString().trim().isNotEmpty &&
              order['delivery_instructions'].toString().trim().toLowerCase() !=
                  'none') ...[
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xFFFFFBEB),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: const Color(0xFFFDE68A)),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.info_outline_rounded,
                    size: 13,
                    color: Color(0xFFD97706),
                  ),
                  const SizedBox(width: 5),
                  Expanded(
                    child: Text(
                      "Note: ${order['delivery_instructions']}",
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF92400E),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],

          if (!isCompleted) ...[
            const SizedBox(height: 12),
            // ── Verify OTP & Deliver Button ──
            SizedBox(
              width: double.infinity,
              height: 44,
              child: ElevatedButton.icon(
                onPressed: () => _handleDeliver(context, ref),
                icon: const Icon(Icons.verified_rounded, size: 16, color: Colors.black),
                label: const Text(
                  'VERIFY OTP & DELIVER',
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                    color: Colors.black,
                  ),
                ),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primary,
                  foregroundColor: Colors.black,
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildDietBadge(String diet) {
    Color color = const Color(0xFF16A34A);
    String label = 'REG';
    if (diet.contains('jain')) {
      color = const Color(0xFFD97706);
      label = 'JAIN';
    } else if (diet.contains('swami')) {
      color = const Color(0xFF111827);
      label = 'SWAMI';
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: color, width: 0.8),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 8.5,
          fontWeight: FontWeight.w900,
          color: color,
        ),
      ),
    );
  }

  String _formatAddress(Map<String, dynamic> order) {
    final dynamic addr = order['delivery_address'] ?? order['address'];
    if (addr is Map) {
      if (addr['formatted_address'] != null &&
          addr['formatted_address'].toString().trim().isNotEmpty) {
        return addr['formatted_address'].toString().trim();
      }
      if (addr['full_address'] != null &&
          addr['full_address'].toString().trim().isNotEmpty) {
        return addr['full_address'].toString().trim();
      }

      final parts = <String>[];
      final flat =
          (addr['flat_no'] ??
                  addr['house_no'] ??
                  addr['flat'] ??
                  addr['building'] ??
                  '')
              .toString()
              .trim();
      if (flat.isNotEmpty) parts.add(flat);

      final line1 =
          (addr['address_line1'] ?? addr['address'] ?? addr['street'] ?? '')
              .toString()
              .trim();
      if (line1.isNotEmpty && !parts.contains(line1)) parts.add(line1);

      final line2 = (addr['address_line2'] ?? '').toString().trim();
      if (line2.isNotEmpty) parts.add(line2);

      final area = (addr['area'] ?? addr['locality'] ?? '').toString().trim();
      if (area.isNotEmpty &&
          !parts.any((p) => p.toLowerCase().contains(area.toLowerCase()))) {
        parts.add(area);
      }

      final city = (addr['city'] ?? '').toString().trim();
      if (city.isNotEmpty &&
          !parts.any((p) => p.toLowerCase().contains(city.toLowerCase()))) {
        parts.add(city);
      }

      final state = (addr['state'] ?? '').toString().trim();
      if (state.isNotEmpty &&
          !parts.any((p) => p.toLowerCase().contains(state.toLowerCase()))) {
        parts.add(state);
      }

      final pincode =
          (addr['pincode'] ?? addr['postal_code'] ?? addr['zip_code'] ?? '')
              .toString()
              .trim();
      if (pincode.isNotEmpty) parts.add(pincode);

      if (parts.isNotEmpty) {
        return parts.join(', ');
      }
    } else if (addr is String && addr.trim().isNotEmpty) {
      return addr.trim();
    }
    return 'Customer Delivery Address';
  }

  String _extractLandmark(Map<String, dynamic> order) {
    final dynamic addr = order['delivery_address'] ?? order['address'];
    if (addr is Map) {
      return (addr['landmark'] ?? addr['area'] ?? '').toString().trim();
    }
    return '';
  }

  Future<void> _callCustomer(BuildContext context, String phone) async {
    final clean = phone.replaceAll(RegExp('[^0-9+]'), '');
    if (clean.isEmpty) {
      CustomToast.show(
        context,
        'No phone number available for this customer',
        isError: true,
      );
      return;
    }
    final uri = Uri.parse('tel:$clean');
    try {
      final launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );
      if (!launched) {
        await launchUrl(uri, mode: LaunchMode.platformDefault);
      }
    } catch (e) {
      try {
        await launchUrl(uri);
      } catch (_) {
        if (context.mounted) {
          CustomToast.show(
            context,
            'Could not open dialer for $phone',
            isError: true,
          );
        }
      }
    }
  }

  Future<void> _openNavigation(
    BuildContext context,
    WidgetRef ref,
    Map<String, dynamic> order,
  ) async {
    final adNotifier = ref.read(adControllerProvider.notifier);
    adNotifier.setSuppression('navigation', true);
    try {
      await _openNavigationInternal(context, order);
    } finally {
      adNotifier.setSuppression('navigation', false);
    }
  }

  Future<void> _openNavigationInternal(
    BuildContext context,
    Map<String, dynamic> order,
  ) async {
    // 1. Direct map link if available in backend payload
    final directUrl =
        order['google_maps_link'] ??
        order['map_url'] ??
        order['maps_url'] ??
        (order['delivery_address'] is Map
            ? (order['delivery_address']['google_maps_link'] ??
                  order['delivery_address']['map_url'])
            : null);

    if (directUrl != null && directUrl.toString().trim().isNotEmpty) {
      final uri = Uri.tryParse(directUrl.toString().trim());
      if (uri != null) {
        if (await _launchMapUri(uri)) return;
      }
    }

    // 2. Extract Latitude & Longitude
    final dynamic addr = order['delivery_address'] ?? order['address'];
    double? lat;
    double? lng;

    if (addr is Map) {
      lat =
          double.tryParse(addr['latitude']?.toString() ?? '') ??
          double.tryParse(addr['lat']?.toString() ?? '') ??
          double.tryParse(addr['delivery_lat']?.toString() ?? '');
      lng =
          double.tryParse(addr['longitude']?.toString() ?? '') ??
          double.tryParse(addr['lng']?.toString() ?? '') ??
          double.tryParse(addr['delivery_lng']?.toString() ?? '');
    }

    lat ??=
        double.tryParse(order['latitude']?.toString() ?? '') ??
        double.tryParse(order['lat']?.toString() ?? '') ??
        double.tryParse(order['delivery_lat']?.toString() ?? '') ??
        double.tryParse(order['drop_lat']?.toString() ?? '');

    lng ??=
        double.tryParse(order['longitude']?.toString() ?? '') ??
        double.tryParse(order['lng']?.toString() ?? '') ??
        double.tryParse(order['delivery_lng']?.toString() ?? '') ??
        double.tryParse(order['drop_lng']?.toString() ?? '');

    if (lat != null && lng != null && lat != 0.0 && lng != 0.0) {
      // Direct navigation link to Google Maps Turn-by-Turn
      final navUri = Uri.parse(
        'https://www.google.com/maps/dir/?api=1&destination=$lat,$lng&travelmode=driving',
      );
      if (await _launchMapUri(navUri)) return;

      // Direct geo intent fallback
      final geoUri = Uri.parse('geo:$lat,$lng?q=$lat,$lng');
      if (await _launchMapUri(geoUri)) return;
    }

    // 3. Fallback: Search via formatted address & landmark
    final formattedAddress = _formatAddress(order);
    final landmark = _extractLandmark(order);
    String query = formattedAddress;
    if (landmark.isNotEmpty &&
        !formattedAddress.toLowerCase().contains(landmark.toLowerCase())) {
      query = '$landmark, $formattedAddress';
    }

    if (query.isNotEmpty && query != 'Customer Delivery Address') {
      final searchUri = Uri.parse(
        'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(query)}',
      );
      if (await _launchMapUri(searchUri)) return;
    }

    if (context.mounted) {
      CustomToast.show(
        context,
        'Could not open Google Maps navigation',
        isError: true,
      );
    }
  }

  Future<bool> _launchMapUri(Uri uri) async {
    try {
      final bool launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );
      if (launched) return true;
    } catch (_) {}

    try {
      final bool launched = await launchUrl(
        uri,
        mode: LaunchMode.platformDefault,
      );
      if (launched) return true;
    } catch (_) {}

    try {
      final bool launched = await launchUrl(uri);
      if (launched) return true;
    } catch (_) {}

    return false;
  }

  Future<void> _handleDeliver(BuildContext context, WidgetRef ref) async {
    final adNotifier = ref.read(adControllerProvider.notifier);
    adNotifier.setSuppression('otp_modal', true);
    final bool? verified;
    try {
      verified = await DeliveryOtpModal.show(context, order: order);
    } finally {
      adNotifier.setSuppression('otp_modal', false);
    }
    if (verified == true) {
      final orderId = order['id'] ?? order['order_id'];
      await ref.read(riderOrdersProvider.notifier).markOrderDelivered(orderId);
      unawaited(AnalyticsService.instance.logOrderDelivered(orderId: orderId));
      if (context.mounted) {
        CustomToast.show(
          context,
          'Order #$orderId delivered successfully! 🎉',
          isSuccess: true,
        );
      }
    }
  }
}
