import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/ad_provider.dart';
import '../providers/rider_orders_provider.dart';
import '../services/analytics_service.dart';
import '../services/auth_service.dart';
import '../services/orders_api.dart';
import '../services/session_service.dart';
import '../theme/app_theme.dart';
import '../widgets/ads/anchored_adaptive_banner_slot.dart';
import '../widgets/ads/native_sponsored_ad_card.dart';
import '../widgets/custom_toast.dart';
import '../widgets/rider_order_card.dart';
import 'mobile_login_screen.dart';

class RiderHomeScreen extends ConsumerStatefulWidget {
  const RiderHomeScreen({super.key});

  @override
  ConsumerState<RiderHomeScreen> createState() => _RiderHomeScreenState();
}

class _RiderHomeScreenState extends ConsumerState<RiderHomeScreen> {
  int _selectedTabIndex = 0;
  String? _riderPhone;
  Map<String, dynamic>? _riderData;

  @override
  void initState() {
    super.initState();
    _loadProfile();
    unawaited(AnalyticsService.instance.logScreenView(screenName: 'rider_active_stops'));
  }

  Future<void> _loadProfile() async {
    final phone = await SessionService.getPhone();
    final data = await SessionService.getUserData();
    final userId = await SessionService.getUserId();
    if (userId != null) {
      unawaited(AnalyticsService.instance.setUserId(userId.toString()));
    }

    if (mounted) {
      setState(() {
        _riderPhone = phone;
        _riderData = data;
      });
    }

    final freshProfile = await OrdersApi.fetchVendorProfile(
      vendorId: userId,
      phone: phone,
    );

    if (freshProfile != null && userId != null && mounted) {
      final merged = Map<String, dynamic>.from(_riderData ?? {});
      merged.addAll(freshProfile);
      await SessionService.saveSession(
        token: (await SessionService.getToken()) ?? '',
        phone: phone ?? '',
        userId: userId,
        userData: merged,
      );
      setState(() {
        _riderData = merged;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final riderState = ref.watch(riderOrdersProvider);

    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: _buildAppBar(riderState),
      bottomNavigationBar: const AnchoredAdaptiveBannerSlot(),
      body: RefreshIndicator(
        onRefresh: () async {
          await ref.read(riderOrdersProvider.notifier).refreshLocation();
          await ref.read(riderOrdersProvider.notifier).fetchOrders();
          await ref.read(adControllerProvider.notifier).refreshConfig();
          await _loadProfile();
          if (!mounted) return;
          CustomToast.show(this.context, 'Feed and profile refreshed');
        },
        child: Column(
          children: [
            // ── 1. Stats Strip ──
            _buildStatsStrip(
              activeCount: riderState.activeOrders.length,
              deliveredCount: riderState.deliveredOrders.length,
              isConnected: riderState.isConnected,
              connectivityMessage: riderState.connectivityMessage,
            ),

            // ── 2. Tab Selector ──
            _buildTabSelector(
              activeCount: riderState.activeOrders.length,
              deliveredCount: riderState.deliveredOrders.length,
            ),

            // ── 3. Tab Body ──
            Expanded(
              child: _selectedTabIndex == 0
                  ? _buildActiveStopsList(riderState)
                  : _selectedTabIndex == 1
                  ? _buildDeliveredList(riderState)
                  : _buildProfileView(riderState),
            ),
          ],
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar(RiderOrdersState riderState) {
    // Restaurant / Kitchen name
    final restaurantName =
        (_riderData?['restaurant_name'] ??
                _riderData?['kitchen_name'] ??
                _riderData?['business_name'] ??
                'Swinzy Kitchen')
            .toString();

    // Owner / Partner name
    final ownerName =
        (_riderData?['name'] ??
                _riderData?['owner_name'] ??
                _riderData?['full_name'] ??
                'harsh rachchh')
            .toString();

    final profileImage = _riderData?['profile_image']?.toString();

    return AppBar(
      backgroundColor: Colors.white,
      elevation: 0.5,
      titleSpacing: 16,
      title: Row(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: Colors.white,
            backgroundImage:
                profileImage != null && profileImage.startsWith('http')
                ? NetworkImage(profileImage)
                : null,
            child: profileImage == null || !profileImage.startsWith('http')
                ? ClipOval(
                    child: Image.asset(
                      'assets/images/app_icon_round.png',
                      fit: BoxFit.cover,
                    ),
                  )
                : null,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                // Restaurant Name
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        restaurantName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.lato(
                          fontSize: 15.5,
                          fontWeight: FontWeight.w900,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(width: 4),
                    const Icon(
                      Icons.verified_rounded,
                      size: 14,
                      color: Color(0xFF10B981),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                // Owner Name + Shift status + Connectivity
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        'Owner: $ownerName',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.lato(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textSecondary,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: !riderState.isConnected
                            ? Colors.orange
                            : (riderState.isOnline
                                  ? const Color(0xFFFFB800)
                                  : Colors.grey),
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 3),
                    Text(
                      !riderState.isConnected
                          ? 'NO INTERNET'
                          : (riderState.isOnline ? 'ON DUTY' : 'OFFLINE'),
                      style: TextStyle(
                        fontSize: 9.5,
                        fontWeight: FontWeight.w900,
                        color: !riderState.isConnected
                            ? Colors.orange
                            : (riderState.isOnline
                                  ? const Color(0xFFD97706)
                                  : Colors.grey),
                        fontFamily: 'Lato',
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
      actions: [
        if (!riderState.isConnected)
          const Padding(
            padding: EdgeInsets.only(right: 8),
            child: Icon(Icons.wifi_off, color: Colors.orange, size: 22),
          ),
        IconButton(
          onPressed: () async {
            CustomToast.show(context, 'Updating orders & profile...');
            await ref.read(riderOrdersProvider.notifier).refreshLocation();
            await ref.read(riderOrdersProvider.notifier).fetchOrders();
            await _loadProfile();
          },
          icon: const Icon(Icons.refresh_rounded, color: AppTheme.textPrimary),
          tooltip: 'Refresh Feed',
        ),
      ],
    );
  }

  Widget _buildStatsStrip({
    required int activeCount,
    required int deliveredCount,
    required bool isConnected,
    String? connectivityMessage,
  }) {
    final Widget connectivityBanner =
        (connectivityMessage != null && connectivityMessage.isNotEmpty)
        ? Container(
            width: double.infinity,
            color: Colors.orange.shade50,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              children: [
                Icon(Icons.wifi_off, size: 16, color: Colors.orange.shade700),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    connectivityMessage,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: Colors.orange.shade700,
                    ),
                  ),
                ),
                if (!isConnected)
                  TextButton(
                    onPressed: () async {
                      await ref
                          .read(riderOrdersProvider.notifier)
                          .refreshLocation();
                      await ref
                          .read(riderOrdersProvider.notifier)
                          .fetchOrders();
                    },
                    child: Text(
                      'Retry',
                      style: TextStyle(
                        color: Colors.orange.shade700,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
              ],
            ),
          )
        : const SizedBox.shrink();

    return Column(
      children: [
        connectivityBanner,
        Container(
          width: double.infinity,
          color: Colors.white,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            children: [
              // Active Stops Badge
              Expanded(
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.pin_drop_rounded,
                        size: 14,
                        color: Color(0xFFD97706),
                      ),
                      const SizedBox(width: 5),
                      Expanded(
                        child: Text(
                          '$activeCount Out for Delivery',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF92400E),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),

              // Done Count Badge
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.task_alt_rounded,
                      size: 14,
                      color: Color(0xFF111827),
                    ),
                    const SizedBox(width: 4),
                    Text(
                      '$deliveredCount Done',
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF111827),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildTabSelector({
    required int activeCount,
    required int deliveredCount,
  }) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFE2E8F0),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          Expanded(
            child: _buildTabButton(
              'Active ($activeCount)',
              0,
              Icons.navigation_rounded,
              const Color(0xFFD97706),
            ),
          ),
          const SizedBox(width: 4),
          Expanded(
            child: _buildTabButton(
              'Delivered ($deliveredCount)',
              1,
              Icons.check_circle_rounded,
              const Color(0xFF111827),
            ),
          ),
          const SizedBox(width: 4),
          Expanded(
            child: _buildTabButton(
              'Profile',
              2,
              Icons.person_rounded,
              const Color(0xFF111827),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabButton(String title, int index, IconData icon, Color color) {
    final isSelected = _selectedTabIndex == index;
    return GestureDetector(
      onTap: () {
        if (_selectedTabIndex == index) return;
        setState(() => _selectedTabIndex = index);
        const tabNames = [
          'rider_active_stops',
          'rider_delivered_orders',
          'rider_profile',
        ];
        if (index >= 0 && index < tabNames.length) {
          unawaited(
            AnalyticsService.instance.logScreenView(screenName: tabNames[index]),
          );
        }
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.06),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 14,
              color: isSelected ? color : Colors.grey.shade600,
            ),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: isSelected ? FontWeight.w900 : FontWeight.w600,
                  color: isSelected ? color : Colors.grey.shade600,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActiveStopsList(RiderOrdersState state) {
    if (state.isLoading && state.activeOrders.isEmpty) {
      return const Center(
        child: CircularProgressIndicator(color: AppTheme.primary),
      );
    }

    if (state.activeOrders.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 90,
                height: 90,
                decoration: BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFFFFB800).withValues(alpha: 0.25),
                      blurRadius: 18,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: ClipOval(
                  child: Padding(
                    padding: const EdgeInsets.all(8),
                    child: Image.asset(
                      'assets/images/app_icon_round.png',
                      fit: BoxFit.contain,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'No Active Deliveries Right Now',
                style: AppTheme.lato(
                  fontSize: 17,
                  fontWeight: FontWeight.w900,
                  color: AppTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                "When kitchens dispatch orders as 'Out for Delivery', they will appear here automatically, sorted by your nearest GPS route.",
                textAlign: TextAlign.center,
                style: AppTheme.lato(
                  fontSize: 13,
                  color: AppTheme.textSecondary,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      itemCount: state.activeOrders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final order = state.activeOrders[index];
        return RiderOrderCard(
          stopNumber: index + 1,
          order: order,
          isCompleted: false,
        );
      },
    );
  }

  Widget _buildDeliveredList(RiderOrdersState state) {
    if (state.deliveredOrders.isEmpty) {
      return Center(
        child: Text(
          'No completed deliveries yet today.',
          style: AppTheme.lato(fontSize: 14, color: AppTheme.textSecondary),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      itemCount: state.deliveredOrders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final order = state.deliveredOrders[index];
        return RiderOrderCard(
          stopNumber: index + 1,
          order: order,
          isCompleted: true,
        );
      },
    );
  }

  Widget _buildProfileView(RiderOrdersState riderState) {
    final restaurantName =
        (_riderData?['restaurant_name'] ??
                _riderData?['kitchen_name'] ??
                _riderData?['business_name'] ??
                'Swinzy Kitchen')
            .toString();

    final ownerName =
        (_riderData?['name'] ??
                _riderData?['owner_name'] ??
                _riderData?['full_name'] ??
                'harsh rachchh')
            .toString();

    final phone =
        _riderPhone ??
        _riderData?['phone'] ??
        _riderData?['mobile'] ??
        '+91 9999999902';

    final email =
        (_riderData?['email'] != null &&
            _riderData!['email'].toString().isNotEmpty &&
            !_riderData!['email'].toString().contains('No email'))
        ? _riderData!['email'].toString()
        : 'yassurani047@gmail.com';

    final profileImage = _riderData?['profile_image']?.toString();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          // ── 1. Hero Profile Banner with Photo & Verified Badge ──
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [
                  Color(0xFF18181B),
                  Color(0xFF09090B),
                  Color(0xFF000000),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.25),
                  blurRadius: 16,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              children: [
                CircleAvatar(
                  radius: 44,
                  backgroundColor: const Color(0xFFFFB800),
                  child: CircleAvatar(
                    radius: 41,
                    backgroundColor: Colors.white,
                    backgroundImage:
                        profileImage != null && profileImage.startsWith('http')
                        ? NetworkImage(profileImage)
                        : null,
                    child:
                        profileImage == null || !profileImage.startsWith('http')
                        ? ClipOval(
                            child: Padding(
                              padding: const EdgeInsets.all(3),
                              child: Image.asset(
                                'assets/images/app_icon_round.png',
                                fit: BoxFit.contain,
                              ),
                            ),
                          )
                        : null,
                  ),
                ),
                const SizedBox(height: 12),

                // Account Type Badge
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.28),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.storefront_rounded,
                        size: 14,
                        color: Color(0xFFFBBF24),
                      ),
                      SizedBox(width: 5),
                      Text(
                        'Swinzy Partner Account',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 11.5,
                          fontWeight: FontWeight.bold,
                          fontFamily: 'Lato',
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),

                // Restaurant / Kitchen Name
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Flexible(
                      child: Text(
                        restaurantName,
                        textAlign: TextAlign.center,
                        style: AppTheme.lato(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    const Icon(
                      Icons.verified_rounded,
                      size: 18,
                      color: Color(0xFF10B981),
                    ),
                  ],
                ),
                const SizedBox(height: 6),

                // Email badge
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.mail_outline_rounded,
                        size: 13,
                        color: Colors.white70,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        email,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          fontFamily: 'Lato',
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          // ── 2. Personal & Kitchen Details Card ──
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 4,
                      height: 16,
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFB800),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Personal & Kitchen Details',
                      style: AppTheme.lato(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                _buildDetailTile(
                  icon: Icons.person_outline_rounded,
                  label: 'Owner / Partner Name',
                  value: ownerName,
                ),
                const Divider(height: 16, color: Color(0xFFF1F5F9)),

                _buildDetailTile(
                  icon: Icons.store_outlined,
                  label: 'Kitchen / Restaurant Name',
                  value: restaurantName,
                ),
                const Divider(height: 16, color: Color(0xFFF1F5F9)),

                _buildDetailTile(
                  icon: Icons.phone_outlined,
                  label: 'Phone Number',
                  value: phone,
                ),
                const Divider(height: 16, color: Color(0xFFF1F5F9)),

                _buildDetailTile(
                  icon: Icons.email_outlined,
                  label: 'Email Address',
                  value: email,
                ),
                const Divider(height: 16, color: Color(0xFFF1F5F9)),

                _buildDetailTile(
                  icon: Icons.place_outlined,
                  label: 'Kitchen Location',
                  value: 'Nana Mava Road, Rajkot, Gujarat',
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          // ── 3. Shift Summary ──
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  "Today's Deliveries",
                  style: AppTheme.lato(
                    fontSize: 14,
                    fontWeight: FontWeight.w900,
                    color: AppTheme.textPrimary,
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF3C7),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Column(
                          children: [
                            Text(
                              '${riderState.activeOrders.length}',
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w900,
                                color: Color(0xFF92400E),
                                fontFamily: 'Lato',
                              ),
                            ),
                            const Text(
                              'Out for Delivery',
                              style: TextStyle(
                                fontSize: 11,
                                color: Color(0xFF92400E),
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Column(
                          children: [
                            Text(
                              '${riderState.deliveredOrders.length}',
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w900,
                                color: Color(0xFF111827),
                                fontFamily: 'Lato',
                              ),
                            ),
                            const Text(
                              'Delivered',
                              style: TextStyle(
                                fontSize: 11,
                                color: Color(0xFF111827),
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          const NativeSponsoredAdCard(),

          const SizedBox(height: 16),

          // ── Logout ──
          ListTile(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
            ),
            tileColor: Colors.white,
            leading: const Icon(Icons.logout_rounded, color: Colors.red),
            title: const Text(
              'Log Out',
              style: TextStyle(
                color: Colors.red,
                fontWeight: FontWeight.bold,
                fontFamily: 'Lato',
              ),
            ),
            onTap: () async {
              await AuthService.logout();
              if (mounted) {
                await Navigator.pushAndRemoveUntil(
                  context,
                  MaterialPageRoute(builder: (_) => const MobileLoginScreen()),
                  (route) => false,
                );
              }
            },
          ),
        ],
      ),
    );
  }

  Widget _buildDetailTile({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, size: 18, color: const Color(0xFF64748B)),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF94A3B8),
                  fontFamily: 'Lato',
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTheme.lato(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                  color: AppTheme.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
