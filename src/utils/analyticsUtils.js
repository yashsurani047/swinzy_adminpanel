export const PORTAL_COMMISSION_RATE = 0.13;
export const NET_EARNING_RATE = 1 - PORTAL_COMMISSION_RATE;

export function computeCommissionBreakdown(grossAmount) {
  const gross = Number(grossAmount) || 0;
  const commission = gross * PORTAL_COMMISSION_RATE;
  const netEarned = gross * NET_EARNING_RATE;
  return { gross, commission, netEarned };
}

export function computePlatformStats({
  customers = [],
  vendors = [],
  orders = [],
  items = [],
  subscriptions = [],
  citiesList = [],
  cityAdminsTable = [],
  dailyDeliverySummary = null,
}) {
  let revenue = 0;
  let validOrdersCount = 0;
  let cancelledOrdersCount = 0;
  let deliveredOrdersCount = 0;
  let outForDeliveryCount = 0;
  let totalPlatformFees = 0;
  let totalHandlingFees = 0;
  let totalGst = 0;
  let totalDiscounts = 0;

  const activeDeliveriesByKitchen = new Map();

  orders.forEach(o => {
    const status = (o.order_status || o.status || '').toLowerCase();
    if (status !== 'cancelled' && status !== 'rejected' && status !== 'failed') {
      validOrdersCount++;
      revenue += parseFloat(o.total_amount) || 0;
      totalPlatformFees += parseFloat(o.platform_fee) || 0;
      totalHandlingFees += parseFloat(o.handling_fee) || 0;
      totalGst += parseFloat(o.gst_amount) || 0;
      totalDiscounts += parseFloat(o.discount_amount) || 0;
      if (status === 'delivered' || status === 'completed') deliveredOrdersCount++;
      if (status === 'out_for_delivery') {
        outForDeliveryCount++;
        const kId = String(o.kitchen_id || o.kitchen || o.vendor_id || o.vendor || '');
        if (kId) activeDeliveriesByKitchen.set(kId, (activeDeliveriesByKitchen.get(kId) || 0) + 1);
      }
    } else {
      cancelledOrdersCount++;
    }
  });

  const verifiedUsers = customers.filter(u => u.is_verified).length;
  const activeUsers = customers.filter(u => u.status === 1 || u.status === undefined).length;
  const payingUsers = customers.filter(
    u => (u.orders_count || 0) > 0 || (parseFloat(u.total_spent) || 0) > 0
  ).length;
  const customerReportedSpend = customers.reduce((sum, u) => sum + (parseFloat(u.total_spent) || 0), 0);
  const totalUserSpend = customerReportedSpend > 0 ? customerReportedSpend : revenue;

  const totalVendors = vendors.length;
  const activeVendors = vendors.filter(v => v.is_active && !v.is_paused).length;
  const verifiedVendors = vendors.filter(v => v.is_verified).length;
  const pausedVendors = vendors.filter(v => v.is_paused).length;
  const tiffinVendors = vendors.filter(v => (v.type || v.vendor_type || 'Tiffin') === 'Tiffin').length;
  const diningVendors = vendors.filter(v => (v.type || v.vendor_type) === 'Dining').length;

  const vendorReportedEarnings = vendors.reduce((sum, v) => sum + (parseFloat(v.total_earnings) || 0), 0);
  const totalVendorEarnings = vendorReportedEarnings > 0 ? vendorReportedEarnings : revenue;
  const totalVendorWalletBalance = vendors.reduce((sum, v) => sum + (parseFloat(v.wallet_balance) || 0), 0);

  // Delivery riders in Swinzy operate via Tiffin vendor/delivery accounts
  const riderVendors = vendors.filter(v => (v.type || v.vendor_type || 'Tiffin') === 'Tiffin');
  const ridersList = riderVendors.map(v => {
    const gross = parseFloat(v.total_earnings) || 0;
    const { commission, netEarned } = computeCommissionBreakdown(gross);
    const activeDispatch = activeDeliveriesByKitchen.get(String(v.id)) || 0;
    return {
      ...v,
      rider_name: v.name || v.restaurant_name || `Rider #${v.id}`,
      hub_name: v.restaurant_name || v.kitchen_name || v.name || 'Tiffin Hub',
      active_dispatches: activeDispatch,
      gross_earned: gross,
      portal_commission: commission,
      net_earned: netEarned,
    };
  });

  const activeTiffinRiders = riderVendors.filter(v => v.is_active && !v.is_paused).length;
  const onDutyRiders = Math.max(
    outForDeliveryCount,
    dailyDeliverySummary?.out_for_delivery || 0
  );

  const activeSubscriptions = subscriptions.filter(
    s => (s.status || '').toLowerCase() === 'active' && !s.is_paused
  ).length;
  const pausedSubscriptions = subscriptions.filter(
    s => s.is_paused || (s.status || '').toLowerCase() === 'paused'
  ).length;
  const subscriptionRevenue = subscriptions
    .filter(s => (s.status || '').toLowerCase() !== 'cancelled')
    .reduce((sum, s) => sum + (parseFloat(s.total_amount) || 0), 0);

  const revenueCommission = computeCommissionBreakdown(revenue);
  const vendorCommission = computeCommissionBreakdown(totalVendorEarnings);

  return {
    totalUsers: customers.length,
    verifiedUsers,
    activeUsers,
    payingUsers,
    totalUserSpend,
    avgSpendPerUser: customers.length > 0 ? totalUserSpend / customers.length : 0,
    avgSpendPerPayingUser: payingUsers > 0 ? totalUserSpend / payingUsers : 0,

    totalOrders: validOrdersCount,
    allOrdersCount: orders.length,
    cancelledOrdersCount,
    deliveredOrdersCount,
    outForDeliveryCount,

    totalItems: items.length,
    verifiedItems: items.filter(i => i.is_verified).length,

    totalVendors,
    activeVendors,
    verifiedVendors,
    pausedVendors,
    tiffinVendors,
    diningVendors,
    totalVendorEarnings,
    portalCommissionFromVendors: vendorCommission.commission,
    netVendorEarningsAfterCommission: vendorCommission.netEarned,
    totalVendorWalletBalance,

    ridersList,
    totalRiders: riderVendors.length,
    activeRiders: activeTiffinRiders,
    onDutyRiders,
    deliveredToday: dailyDeliverySummary?.delivered_today || 0,

    totalRevenue: revenue,
    portalCommissionAmount: revenueCommission.commission,
    netRevenueAfterCommission: revenueCommission.netEarned,
    avgOrderValue: validOrdersCount > 0 ? revenue / validOrdersCount : 0,
    totalPlatformFees,
    totalHandlingFees,
    totalGst,
    totalDiscounts,

    totalSubscriptions: subscriptions.length,
    activeSubscriptions,
    pausedSubscriptions,
    subscriptionRevenue,
    totalCities: citiesList.length,
    activeCities: citiesList.filter(c => c.is_active !== false).length,
    approvedCityAdmins: cityAdminsTable.filter(a => a.is_approved).length,
  };
}
