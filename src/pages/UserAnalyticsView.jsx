import React, { useState, useMemo, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, LabelList, Cell, PieChart, Pie
} from 'recharts';
import {
  TrendingDown, Users, ShoppingCart, CreditCard, AlertTriangle,
  RefreshCw, Clock, Activity, ArrowRight, ChevronDown, ChevronUp,
  MousePointerClick, Store, Bike, Wallet, ShoppingBag, Calendar,
  Download, Search, Award, CheckCircle2, Percent
} from 'lucide-react';
import { FUNNEL_STAGES, getEmptyFunnelData, fetchFunnelData } from '../services/analyticsService';
import { computeCommissionBreakdown, PORTAL_COMMISSION_RATE } from '../utils/analyticsUtils';

// ─── helpers ──────────────────────────────────────────────
function fmtCurrency(val) {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}
function fmtTime(isoStr) {
  if (!isoStr) return '—';
  return new Date(isoStr).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  });
}
function fmtDuration(secs) {
  if (!secs) return '—';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function pct(a, b) {
  if (!b) return '0';
  return ((a / b) * 100).toFixed(1);
}
function dropPct(current, previous) {
  if (!previous) return null;
  return (((previous - current) / previous) * 100).toFixed(1);
}
function downloadCsv(filename, headers, rows) {
  const csv = [
    headers.join(','),
    ...rows.map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const STAGE_LABEL_MAP = {
  item_viewed: 'Browsed Items',
  cart_add: 'Added to Cart',
  checkout_started: 'Started Checkout',
  address_selected: 'Selected Address',
  payment_method_chosen: 'Chose Payment',
  order_placed: 'Order Placed',
};

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#ef4444', '#8b5cf6'];

function KpiCard({ icon: Icon, label, value, sub, color, iconBg }) {
  return (
    <div className="kpi-card-modern">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="stat-title">{label}</span>
        <div style={{
          width: 40, height: 40, borderRadius: '11px',
          background: iconBg || 'rgba(99,102,241,0.12)',
          color: color || '#6366f1',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Icon size={20} />
        </div>
      </div>
      <div className="stat-value" style={{ fontSize: '1.65rem' }}>{value}</div>
      {sub && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 500 }}>{sub}</div>}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────
export default function UserAnalyticsView({
  stats = {},
  customers = [],
  vendors = [],
  orders = [],
  subscriptions = [],
  citiesList = [],
  cityAdminsTable = [],
  dailyDeliverySummary = null,
  cityScope = null,
  onRefresh
}) {
  const [activeSubTab, setActiveSubTab] = useState('platform'); // 'platform' | 'funnel'
  const [directoryFilter, setDirectoryFilter] = useState('all'); // 'all' | 'vendors' | 'consumers' | 'riders'
  const [customerSearch, setCustomerSearch] = useState('');
  const [vendorSearch, setVendorSearch] = useState('');
  const [riderSearch, setRiderSearch] = useState('');

  // Funnel State
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('7d');
  const [expandedUser, setExpandedUser] = useState(null);
  const [useMock, setUseMock] = useState(false);

  const load = async (range = dateRange) => {
    setLoading(true);
    const live = await fetchFunnelData(range, cityScope);
    if (live) {
      setData(live);
      setUseMock(false);
    } else {
      setData(getEmptyFunnelData());
      setUseMock(true);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [dateRange, cityScope]);

  // ── Platform Analytics Aggregations ──
  const cityBreakdown = useMemo(() => {
    const map = new Map();
    const ensure = (rawCity) => {
      const key = (rawCity || 'Unassigned').trim() || 'Unassigned';
      if (!map.has(key)) {
        map.set(key, { city: key, revenue: 0, netRevenue: 0, commission: 0, orders: 0, vendors: 0 });
      }
      return map.get(key);
    };

    vendors.forEach(v => {
      const entry = ensure(v.city);
      entry.vendors += 1;
    });

    orders.forEach(o => {
      const st = (o.order_status || o.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'rejected' || st === 'failed') return;
      const cityName = o.delivery_city && o.delivery_city !== 'N/A' ? o.delivery_city : (cityScope || 'Unassigned');
      const entry = ensure(cityName);
      const amt = parseFloat(o.total_amount) || 0;
      const { commission, netEarned } = computeCommissionBreakdown(amt);
      entry.orders += 1;
      entry.revenue += amt;
      entry.commission += commission;
      entry.netRevenue += netEarned;
    });

    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders)
      .slice(0, 8);
  }, [orders, vendors, cityScope]);

  const orderStatusData = useMemo(() => {
    const counts = {};
    orders.forEach(o => {
      const st = (o.order_status || o.status || 'pending').toLowerCase();
      const label = st.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [orders]);

  const paymentMethodData = useMemo(() => {
    const map = new Map();
    orders.forEach(o => {
      const st = (o.order_status || o.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'rejected' || st === 'failed') return;
      const method = (o.payment_method || 'Online').trim();
      const key = method.toLowerCase().includes('cod') || method.toLowerCase().includes('cash')
        ? 'Cash on Delivery'
        : method.toLowerCase().includes('wallet')
          ? 'Wallet'
          : 'Online / Razorpay';
      const prev = map.get(key) || { name: key, orders: 0, amount: 0 };
      prev.orders += 1;
      prev.amount += parseFloat(o.total_amount) || 0;
      map.set(key, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [orders]);

  const sortedCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return [...customers]
      .filter(c => {
        if (!q) return true;
        return (
          (c.name || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.city || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (parseFloat(b.total_spent) || 0) - (parseFloat(a.total_spent) || 0));
  }, [customers, customerSearch]);

  const sortedVendors = useMemo(() => {
    const q = vendorSearch.trim().toLowerCase();
    return [...vendors]
      .filter(v => {
        if (!q) return true;
        return (
          (v.restaurant_name || '').toLowerCase().includes(q) ||
          (v.name || '').toLowerCase().includes(q) ||
          (v.city || '').toLowerCase().includes(q) ||
          (v.email || '').toLowerCase().includes(q) ||
          (v.phone || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (parseFloat(b.total_earnings) || 0) - (parseFloat(a.total_earnings) || 0));
  }, [vendors, vendorSearch]);

  const ridersSource = useMemo(() => {
    if (Array.isArray(stats.ridersList) && stats.ridersList.length > 0) {
      return stats.ridersList;
    }
    return vendors
      .filter(v => (v.type || v.vendor_type || 'Tiffin') === 'Tiffin')
      .map(v => {
        const gross = parseFloat(v.total_earnings) || 0;
        const { commission, netEarned } = computeCommissionBreakdown(gross);
        return {
          ...v,
          rider_name: v.name || v.restaurant_name || `Rider #${v.id}`,
          hub_name: v.restaurant_name || v.kitchen_name || v.name || 'Tiffin Hub',
          active_dispatches: 0,
          gross_earned: gross,
          portal_commission: commission,
          net_earned: netEarned,
        };
      });
  }, [stats.ridersList, vendors]);

  const sortedRiders = useMemo(() => {
    const q = riderSearch.trim().toLowerCase();
    return [...ridersSource]
      .filter(r => {
        if (!q) return true;
        return (
          (r.rider_name || '').toLowerCase().includes(q) ||
          (r.hub_name || '').toLowerCase().includes(q) ||
          (r.phone || '').toLowerCase().includes(q) ||
          (r.email || '').toLowerCase().includes(q) ||
          (r.city || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.gross_earned || 0) - (a.gross_earned || 0));
  }, [ridersSource, riderSearch]);

  // ── Funnel Calculations ──
  const funnelRows = useMemo(() => {
    if (!data?.funnel) return [];
    return FUNNEL_STAGES.map((stage, i) => {
      const count = data.funnel[stage.key] || 0;
      const prevCount = i > 0 ? (data.funnel[FUNNEL_STAGES[i - 1].key] || 0) : count;
      const drop = i > 0 ? dropPct(count, prevCount) : null;
      const convFromTop = pct(count, data.funnel[FUNNEL_STAGES[0].key] || 1);
      return { ...stage, count, drop, convFromTop };
    });
  }, [data]);

  const topCount = funnelRows[0]?.count || 1;
  const funnelChartData = funnelRows.map(r => ({ name: r.label, users: r.count, fill: r.color }));
  const dailyData = data?.daily_events || [];

  const grossBase = stats.totalVendorEarnings ?? stats.totalRevenue ?? 0;
  const portalCommissionTotal = stats.portalCommissionFromVendors ?? (grossBase * PORTAL_COMMISSION_RATE);
  const netEarnedTotal = stats.netVendorEarningsAfterCommission ?? (grossBase - portalCommissionTotal);

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header">
        <div className="page-title">
          <h2>{cityScope ? `${cityScope} Analytics & Personal Data` : 'Platform & User Analytics'}</h2>
          <p>
            {cityScope
              ? `Vendors, consumers, riders, personal contact details, and net earnings after 13% portal commission in ${cityScope}.`
              : 'Complete breakdown of vendors, consumers, riders, personal details, spending, and net earnings after 13% portal commission.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="seg-tabs">
            <button
              type="button"
              className={`seg-tab-btn ${activeSubTab === 'platform' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('platform')}
            >
              <Wallet size={15} />
              <span>Vendors, Consumers & Riders</span>
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${activeSubTab === 'funnel' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('funnel')}
            >
              <Activity size={15} />
              <span>Funnel & Drop-offs</span>
            </button>
          </div>

          <button
            className="btn-refresh"
            onClick={() => {
              if (onRefresh) onRefresh();
              load();
            }}
          >
            <RefreshCw size={16} />
            <span>Sync Analytics</span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          TAB 1: PLATFORM, VENDORS, CONSUMERS, RIDERS & 13% COMMISSION
      ════════════════════════════════════════════════════════ */}
      {activeSubTab === 'platform' && (
        <div>
          {/* 13% Portal Commission Financial Settlement Banner */}
          <div className="card-section" style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #312e81 100%)',
            color: '#ffffff',
            border: 'none',
            padding: '22px 26px',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.14)', padding: '4px 12px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.6px', textTransform: 'uppercase', marginBottom: 8 }}>
                  <Percent size={13} /> Portal Commission Policy: 13% Decided
                </div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
                  {cityScope ? `${cityScope} Earnings After 13% Commission` : 'Platform Earnings After 13% Commission'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'rgba(255,255,255,0.78)' }}>
                  Gross Vendor/Order Volume minus 13% portal fee = 87% net partner earnings
                </p>
              </div>

              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.6px', color: 'rgba(255,255,255,0.7)', fontWeight: 700 }}>Gross Earned</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{fmtCurrency(grossBase)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#fde68a', fontWeight: 700 }}>Portal Cut (13%)</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fde68a', fontVariantNumeric: 'tabular-nums' }}>-{fmtCurrency(portalCommissionTotal)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#6ee7b7', fontWeight: 700 }}>Net Earned (87%)</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#6ee7b7', fontVariantNumeric: 'tabular-nums' }}>{fmtCurrency(netEarnedTotal)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Executive KPI Grid */}
          <div className="kpi-grid-modern">
            <KpiCard
              icon={Store}
              label="Total Vendors"
              value={(stats.totalVendors ?? vendors.length).toLocaleString('en-IN')}
              sub={`${stats.activeVendors || 0} active • ${stats.verifiedVendors || 0} verified (${stats.tiffinVendors || 0} Tiffin, ${stats.diningVendors || 0} Dining)`}
              color="#f59e0b"
              iconBg="rgba(245,158,11,0.12)"
            />
            <KpiCard
              icon={Users}
              label="Total Consumers"
              value={(stats.totalUsers ?? customers.length).toLocaleString('en-IN')}
              sub={`${stats.verifiedUsers || 0} verified • ${stats.payingUsers || 0} paying (${pct(stats.payingUsers || 0, stats.totalUsers || 1)}%)`}
              color="#6366f1"
              iconBg="rgba(99,102,241,0.12)"
            />
            <KpiCard
              icon={Bike}
              label="Total Riders / Fleet"
              value={(stats.totalRiders ?? ridersSource.length).toLocaleString('en-IN')}
              sub={`${stats.activeRiders || 0} active fleet • ${stats.onDutyRiders || 0} out for delivery • ${stats.deliveredToday || 0} delivered today`}
              color="#0ea5e9"
              iconBg="rgba(14,165,233,0.12)"
            />
            <KpiCard
              icon={Wallet}
              label="Total Consumer Spend"
              value={fmtCurrency(stats.totalUserSpend || stats.totalRevenue || 0)}
              sub={`Avg ${fmtCurrency(stats.avgSpendPerUser || 0)}/consumer • ${fmtCurrency(stats.avgSpendPerPayingUser || 0)}/buyer`}
              color="#10b981"
              iconBg="rgba(16,185,129,0.12)"
            />
            <KpiCard
              icon={Percent}
              label="Portal Commission (13%)"
              value={fmtCurrency(portalCommissionTotal)}
              sub={`13% of ${fmtCurrency(grossBase)} gross earnings`}
              color="#8b5cf6"
              iconBg="rgba(139,92,246,0.12)"
            />
            <KpiCard
              icon={Award}
              label="Net Partner Earned (87%)"
              value={fmtCurrency(netEarnedTotal)}
              sub={`Wallet held: ${fmtCurrency(stats.totalVendorWalletBalance || 0)}`}
              color="#059669"
              iconBg="rgba(5,150,105,0.12)"
            />
            <KpiCard
              icon={ShoppingBag}
              label="Orders & AOV"
              value={(stats.totalOrders || 0).toLocaleString('en-IN')}
              sub={`${stats.deliveredOrdersCount || 0} delivered • AOV ${fmtCurrency(stats.avgOrderValue || 0)}`}
              color="#ec4899"
              iconBg="rgba(236,72,153,0.12)"
            />
            <KpiCard
              icon={Calendar}
              label="Subscriptions & Fees"
              value={`${stats.activeSubscriptions || 0} Active`}
              sub={`${stats.totalSubscriptions || subscriptions.length} total • ${fmtCurrency(stats.subscriptionRevenue || 0)} value • ${citiesList.length || 1} cities${cityAdminsTable.length ? ` • ${cityAdminsTable.filter(a => a.is_approved).length} admins` : ''}`}
              color="#14b8a6"
              iconBg="rgba(20,184,166,0.12)"
            />
          </div>

          {/* Daily Delivery / Rider Duty Pulse Banner */}
          {dailyDeliverySummary && (
            <div className="card-section" style={{
              background: 'linear-gradient(135deg, rgba(14,165,233,0.08), rgba(99,102,241,0.06))',
              borderColor: 'rgba(14,165,233,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              padding: '18px 24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: 42, height: 42, borderRadius: '12px',
                  background: '#0ea5e9', color: '#ffffff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Bike size={22} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--text-main)' }}>
                    Live Rider & Subscription Delivery Pulse ({dailyDeliverySummary.date})
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Delivery riders operate via Tiffin vendor accounts & daily duty dispatches
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Active Subs Today</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{dailyDeliverySummary.total_active_subscriptions || 0}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Preparing</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f59e0b' }}>{dailyDeliverySummary.preparing_or_locked || 0}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Out for Delivery</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0ea5e9' }}>{dailyDeliverySummary.out_for_delivery || 0}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Delivered Today</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#10b981' }}>{dailyDeliverySummary.delivered_today || 0}</div>
                </div>
              </div>
            </div>
          )}

          {/* City Revenue & Order Status Split Charts */}
          <div className="analytics-two-col">
            <div className="card-section" style={{ marginBottom: 0 }}>
              <div className="section-title">
                <span>{cityScope ? `${cityScope} Gross vs Net (After 13%)` : 'City-Wise Gross, 13% Commission & Net'}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {cityBreakdown.length} {cityBreakdown.length === 1 ? 'City' : 'Cities'}
                </span>
              </div>
              {cityBreakdown.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No city order data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={290}>
                  <BarChart data={cityBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="city" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <Tooltip
                      contentStyle={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 12 }}
                      formatter={(value, name) => [fmtCurrency(value), name]}
                    />
                    <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                    <Bar dataKey="revenue" name="Gross (₹)" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="netRevenue" name="Net 87% (₹)" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="commission" name="13% Cut (₹)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card-section" style={{ marginBottom: 0 }}>
              <div className="section-title">
                <span>Order Status & Payment Breakdown</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>{orders.length} Total Orders</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'center' }}>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={orderStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {orderStatusData.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {orderStatusData.map((item, idx) => (
                    <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-main)', fontWeight: 600 }}>
                        <span style={{ width: 9, height: 9, borderRadius: '50%', background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                        {item.name}
                      </span>
                      <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{item.value}</span>
                    </div>
                  ))}

                  {paymentMethodData.length > 0 && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--border-color)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                        Payment Split
                      </div>
                      {paymentMethodData.map(pm => (
                        <div key={pm.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                          <span style={{ color: 'var(--text-muted)' }}>{pm.name} ({pm.orders})</span>
                          <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{fmtCurrency(pm.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Directory Filter Pills */}
          <div className="filter-pills" style={{ marginTop: 24, marginBottom: 16 }}>
            {[
              { id: 'all', label: 'All Personal & Earning Data', count: vendors.length + customers.length + ridersSource.length },
              { id: 'vendors', label: 'Vendors & 13% Commission', count: vendors.length },
              { id: 'consumers', label: 'Consumers & Spend', count: customers.length },
              { id: 'riders', label: 'Riders & Fleet Earnings', count: ridersSource.length },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`filter-pill-btn ${directoryFilter === tab.id ? 'active-all' : ''}`}
                onClick={() => setDirectoryFilter(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="filter-count-badge">{tab.count}</span>
              </button>
            ))}
          </div>

          {/* 1. VENDORS DIRECTORY (ALL DATA + PERSONAL DATA + 13% COMMISSION) */}
          {(directoryFilter === 'all' || directoryFilter === 'vendors') && (
            <div className="card-section" style={{ padding: 0 }}>
              <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                    Vendors Personal Data & Net Earnings ({sortedVendors.length})
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Owner personal contact details, kitchen info, gross earnings, 13% portal commission, and 87% net earned
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="search-bar" style={{ width: 240 }}>
                    <Search size={15} color="var(--text-muted)" />
                    <input
                      type="text"
                      placeholder="Filter vendors, owner, city..."
                      value={vendorSearch}
                      onChange={e => setVendorSearch(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
                    onClick={() => downloadCsv(
                      `swinzy_vendors_commission_${new Date().toISOString().slice(0, 10)}.csv`,
                      ['ID', 'Kitchen', 'Owner Name', 'Email', 'Phone', 'City', 'Address', 'Type', 'Status', 'Verified', 'Orders', 'Active Subs', 'Gross Earned', 'Portal 13% Fee', 'Net Earned (87%)', 'Wallet Balance'],
                      sortedVendors.map(v => {
                        const { gross, commission, netEarned } = computeCommissionBreakdown(v.total_earnings || 0);
                        return [
                          v.id,
                          v.restaurant_name || v.kitchen_name || v.name,
                          v.name,
                          v.email || '',
                          v.phone || '',
                          v.city || '',
                          v.address || '',
                          v.type || 'Tiffin',
                          v.is_active ? 'Active' : 'Inactive',
                          v.is_verified ? 'Yes' : 'No',
                          v.total_orders || 0,
                          v.active_subscriptions_count || 0,
                          gross.toFixed(2),
                          commission.toFixed(2),
                          netEarned.toFixed(2),
                          v.wallet_balance || 0
                        ];
                      })
                    )}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Kitchen & Owner</th>
                      <th>Personal Contact</th>
                      <th>City & Address</th>
                      <th>Type & Status</th>
                      <th>Orders / Subs</th>
                      <th style={{ textAlign: 'right' }}>Gross Earned</th>
                      <th style={{ textAlign: 'right' }}>Portal (13%)</th>
                      <th style={{ textAlign: 'right' }}>Net Earned (87%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedVendors.slice(0, 25).map(v => {
                      const { gross, commission, netEarned } = computeCommissionBreakdown(v.total_earnings || 0);
                      return (
                        <tr key={v.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{v.restaurant_name || v.kitchen_name || v.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Owner: {v.name || '—'} (#{v.id})</div>
                          </td>
                          <td>
                            <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{v.phone || '—'}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.email || '—'}</div>
                          </td>
                          <td style={{ maxWidth: 220 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{v.city || 'Unassigned'}</div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {v.address || 'No address listed'}
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                              <span className="badge-primary" style={{
                                background: (v.type || 'Tiffin') === 'Dining' ? 'rgba(245,158,11,0.12)' : 'rgba(14,165,233,0.12)',
                                color: (v.type || 'Tiffin') === 'Dining' ? '#b45309' : '#0369a1'
                              }}>
                                {v.type || 'Tiffin'}
                              </span>
                              <span className={`status-badge ${v.is_active && !v.is_paused ? 'active' : 'inactive'}`}>
                                {v.is_paused ? 'Paused' : v.is_active ? 'Online' : 'Offline'}
                              </span>
                            </div>
                          </td>
                          <td style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            {v.total_orders || 0} / {v.active_subscriptions_count || 0}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            {fmtCurrency(gross)}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: '#d97706', fontVariantNumeric: 'tabular-nums' }}>
                            -{fmtCurrency(commission)}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                            {fmtCurrency(netEarned)}
                          </td>
                        </tr>
                      );
                    })}
                    {sortedVendors.length === 0 && (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No vendors match your filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. CONSUMERS DIRECTORY (ALL DATA + PERSONAL DATA + SPEND) */}
          {(directoryFilter === 'all' || directoryFilter === 'consumers') && (
            <div className="card-section" style={{ padding: 0 }}>
              <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                    Consumers Personal Data & Spending ({sortedCustomers.length})
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Full consumer personal contact records, verification status, order count, and total amount spent
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="search-bar" style={{ width: 240 }}>
                    <Search size={15} color="var(--text-muted)" />
                    <input
                      type="text"
                      placeholder="Filter consumers by name, phone..."
                      value={customerSearch}
                      onChange={e => setCustomerSearch(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
                    onClick={() => downloadCsv(
                      `swinzy_consumers_spend_${new Date().toISOString().slice(0, 10)}.csv`,
                      ['ID', 'Name', 'Phone', 'Email', 'City', 'Verified', 'Status', 'Orders', 'Active Subscriptions', 'Total Spent'],
                      sortedCustomers.map(c => [
                        c.id,
                        c.name || '',
                        c.phone || '',
                        c.email || '',
                        c.city || cityScope || '',
                        c.is_verified ? 'Yes' : 'No',
                        c.status === 1 ? 'Active' : 'Inactive',
                        c.orders_count || 0,
                        c.subscriptions_count || 0,
                        c.total_spent || 0
                      ])
                    )}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Consumer</th>
                      <th>Personal Phone & Email</th>
                      <th>Joined</th>
                      <th>Status & Verification</th>
                      <th>Orders / Subs</th>
                      <th style={{ textAlign: 'right' }}>Avg / Order</th>
                      <th style={{ textAlign: 'right' }}>Total Spent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedCustomers.slice(0, 25).map(u => {
                      const spent = parseFloat(u.total_spent) || 0;
                      const ordCount = u.orders_count || 0;
                      const avg = ordCount > 0 ? spent / ordCount : 0;
                      return (
                        <tr key={u.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{u.name || `User #${u.id}`}</div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>ID #{u.id}{u.city ? ` • ${u.city}` : ''}</div>
                          </td>
                          <td>
                            <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{u.phone || '—'}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email || '—'}</div>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {u.created_at ? fmtTime(u.created_at) : '—'}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {u.is_verified ? (
                                <span className="status-badge approved"><CheckCircle2 size={12} /> Verified</span>
                              ) : (
                                <span className="status-badge pending">Unverified</span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            {ordCount} / {u.subscriptions_count || 0}
                          </td>
                          <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: 'var(--text-muted)' }}>{fmtCurrency(avg)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                            {fmtCurrency(spent)}
                          </td>
                        </tr>
                      );
                    })}
                    {sortedCustomers.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No consumers match your filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. RIDERS / DELIVERY FLEET DIRECTORY (ALL DATA + PERSONAL DATA + 13% COMMISSION) */}
          {(directoryFilter === 'all' || directoryFilter === 'riders') && (
            <div className="card-section" style={{ padding: 0 }}>
              <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                    Riders & Delivery Fleet Personal Data ({sortedRiders.length})
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Personal contact details, hub assignment, active dispatches, and net earned after 13% portal commission
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="search-bar" style={{ width: 240 }}>
                    <Search size={15} color="var(--text-muted)" />
                    <input
                      type="text"
                      placeholder="Filter riders, phone, city..."
                      value={riderSearch}
                      onChange={e => setRiderSearch(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
                    onClick={() => downloadCsv(
                      `swinzy_riders_fleet_${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Rider ID', 'Rider Name', 'Hub / Kitchen', 'Phone', 'Email', 'City', 'Address', 'Status', 'Active Dispatches', 'Total Deliveries', 'Gross Earned', 'Portal 13% Fee', 'Net Earned (87%)'],
                      sortedRiders.map(r => [
                        r.id,
                        r.rider_name,
                        r.hub_name,
                        r.phone || '',
                        r.email || '',
                        r.city || '',
                        r.address || '',
                        r.is_active && !r.is_paused ? 'On Duty / Online' : 'Offline',
                        r.active_dispatches || 0,
                        r.total_orders || 0,
                        (r.gross_earned || 0).toFixed(2),
                        (r.portal_commission || 0).toFixed(2),
                        (r.net_earned || 0).toFixed(2)
                      ])
                    )}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Rider / Delivery Partner</th>
                      <th>Personal Phone & Email</th>
                      <th>Hub & City Address</th>
                      <th>Duty Status</th>
                      <th>Active / Total Trips</th>
                      <th style={{ textAlign: 'right' }}>Gross</th>
                      <th style={{ textAlign: 'right' }}>Portal (13%)</th>
                      <th style={{ textAlign: 'right' }}>Net Earned (87%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRiders.slice(0, 25).map(r => (
                      <tr key={r.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{r.rider_name}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Hub: {r.hub_name} (#{r.id})</div>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{r.phone || '—'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.email || '—'}</div>
                        </td>
                        <td style={{ maxWidth: 220 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{r.city || 'Unassigned'}</div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {r.address || 'No address listed'}
                          </div>
                        </td>
                        <td>
                          <span className={`status-badge ${r.active_dispatches > 0 ? 'processing' : r.is_active && !r.is_paused ? 'active' : 'inactive'}`}>
                            {r.active_dispatches > 0 ? `Delivering (${r.active_dispatches})` : r.is_active && !r.is_paused ? 'Active Fleet' : 'Offline'}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {r.active_dispatches || 0} / {r.total_orders || 0}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {fmtCurrency(r.gross_earned || 0)}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#d97706', fontVariantNumeric: 'tabular-nums' }}>
                          -{fmtCurrency(r.portal_commission || 0)}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtCurrency(r.net_earned || 0)}
                        </td>
                      </tr>
                    ))}
                    {sortedRiders.length === 0 && (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No riders / delivery fleet partners match your filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          TAB 2: CONVERSION FUNNEL & USER BEHAVIOUR
      ════════════════════════════════════════════════════════ */}
      {activeSubTab === 'funnel' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Order Conversion Funnel & Drop-offs</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>Track where users drop off between browsing items and placing an order.</p>
            </div>
            <div className="filter-group" style={{ marginBottom: 0, minWidth: 150 }}>
              <select value={dateRange} onChange={e => setDateRange(e.target.value)}>
                <option value="1d">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="all">All Time</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '45vh', gap: 16 }}>
              <RefreshCw className="spinner" size={36} color="var(--primary-color)" />
              <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Loading funnel telemetry...</p>
            </div>
          ) : (
            <>
              {useMock && (
                <div style={{
                  background: 'linear-gradient(90deg,rgba(245,158,11,0.15),rgba(245,158,11,0.05))',
                  border: '1px solid #fbbf24',
                  borderRadius: 12, padding: '10px 16px',
                  display: 'flex', alignItems: 'center', gap: 10,
                  marginBottom: 24, fontSize: '0.85rem', color: '#92400e', fontWeight: 600
                }}>
                  <AlertTriangle size={16} color="#f59e0b" />
                  Live funnel events unavailable right now from <code style={{ background: 'rgba(245,158,11,0.2)', padding: '2px 6px', borderRadius: 4 }}>GET /api/events/funnel/</code>. Click Refresh to retry.
                </div>
              )}

              <div className="kpi-grid-modern" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                <KpiCard icon={Users} label="Total Events" value={(data?.total_events || 0).toLocaleString('en-IN')} sub="across all sessions" color="#6366f1" iconBg="rgba(99,102,241,0.12)" />
                <KpiCard icon={ShoppingCart} label="Cart Abandonments" value={(data?.cart_abandoned_count || 0).toLocaleString('en-IN')} sub="added cart, no order" color="#f59e0b" iconBg="rgba(245,158,11,0.12)" />
                <KpiCard icon={CreditCard} label="Payment Failures" value={(data?.payment_fail_count || 0).toLocaleString('en-IN')} sub="failed at payment step" color="#ef4444" iconBg="rgba(239,68,68,0.10)" />
                <KpiCard icon={Clock} label="Avg Session Length" value={fmtDuration(data?.avg_session_duration_sec)} sub="per user session" color="#10b981" iconBg="rgba(16,185,129,0.10)" />
                <KpiCard icon={MousePointerClick} label="Overall Conversion" value={`${pct(data?.funnel?.order_placed || 0, data?.funnel?.item_viewed || 1)}%`} sub="browse → order" color="#8b5cf6" iconBg="rgba(139,92,246,0.10)" />
              </div>

              <div className="analytics-two-col">
                <div className="card-section" style={{ marginBottom: 0 }}>
                  <div className="section-title" style={{ marginBottom: 20 }}>
                    <span>Order Conversion Funnel</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'var(--bg)', padding: '3px 10px', borderRadius: 20, border: '1px solid var(--border-color)' }}>
                      {dateRange === '1d' ? 'Today' : dateRange === '7d' ? 'Last 7 Days' : dateRange === '30d' ? 'Last 30 Days' : 'All Time'}
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={funnelChartData} layout="vertical" margin={{ left: 10, right: 30, top: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-color)" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <Tooltip
                        contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 10, fontSize: 12 }}
                        formatter={(value) => [value.toLocaleString('en-IN'), 'Users']}
                      />
                      <Bar dataKey="users" radius={[0, 6, 6, 0]}>
                        {funnelChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                        <LabelList dataKey="users" position="right" style={{ fontSize: 11, fill: 'var(--text-muted)', fontWeight: 600 }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="card-section" style={{ padding: 0, marginBottom: 0 }}>
                  <div style={{ padding: '20px 20px 12px' }}>
                    <div className="section-title" style={{ marginBottom: 0 }}>
                      <span>Stage-by-Stage Drop-off</span>
                    </div>
                  </div>
                  <div style={{ padding: '0 4px' }}>
                    {funnelRows.map((stage, i) => {
                      const barWidth = pct(stage.count, topCount);
                      return (
                        <div key={stage.key} style={{
                          padding: '14px 20px',
                          borderBottom: i < funnelRows.length - 1 ? '1px solid var(--border-color)' : 'none',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: '1.1rem' }}>{stage.icon}</span>
                              <div>
                                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)' }}>{stage.label}</span>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{stage.count.toLocaleString('en-IN')} users • {stage.convFromTop}% of top</div>
                              </div>
                            </div>
                            {stage.drop !== null && (
                              <div style={{
                                background: parseFloat(stage.drop) > 30 ? 'rgba(239,68,68,0.1)' : parseFloat(stage.drop) > 15 ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)',
                                color: parseFloat(stage.drop) > 30 ? '#ef4444' : parseFloat(stage.drop) > 15 ? '#f59e0b' : '#10b981',
                                borderRadius: 20, padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4
                              }}>
                                <TrendingDown size={12} /> -{stage.drop}% dropped
                              </div>
                            )}
                          </div>
                          <div style={{ background: 'var(--border-color)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                            <div style={{ width: `${barWidth}%`, height: '100%', background: stage.color, borderRadius: 4, transition: 'width 0.8s ease' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {dailyData.length > 0 && (
                <div className="card-section" style={{ marginTop: 24 }}>
                  <div className="section-title" style={{ marginBottom: 20 }}>
                    <span>Daily Event Trend (Last 7 Days)</span>
                  </div>
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={dailyData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <Tooltip contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 10, fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                      <Line type="monotone" dataKey="item_viewed" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="Browsed Items" />
                      <Line type="monotone" dataKey="cart_add" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} name="Cart Adds" />
                      <Line type="monotone" dataKey="checkout_started" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="Checkout Started" />
                      <Line type="monotone" dataKey="order_placed" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Orders Placed" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {data?.top_drop_off_users?.length > 0 && (
                <div className="card-section" style={{ padding: 0 }}>
                  <div style={{ padding: '20px 24px 14px' }}>
                    <div className="section-title" style={{ marginBottom: 4 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertTriangle size={18} color="#f59e0b" />
                        Users Stuck in the Funnel
                      </span>
                      <span style={{
                        background: 'rgba(239,68,68,0.1)', color: '#ef4444',
                        padding: '3px 12px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700
                      }}>
                        {data.top_drop_off_users.length} Identified
                      </span>
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                      These users started the order journey but didn&apos;t complete it. Last funnel step they reached is shown.
                    </p>
                  </div>

                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Phone</th>
                          <th style={{ minWidth: 170 }}>Last Step Reached</th>
                          <th style={{ minWidth: 130 }}>Cart Items</th>
                          <th style={{ minWidth: 160 }}>Last Seen</th>
                          <th>Journey</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.top_drop_off_users.map(user => {
                          const stageIndex = FUNNEL_STAGES.findIndex(s => s.key === user.last_event);
                          const stage = FUNNEL_STAGES[stageIndex] || {};
                          const isExpanded = expandedUser === user.user_id;
                          return (
                            <React.Fragment key={user.user_id}>
                              <tr style={{ cursor: 'pointer' }} onClick={() => setExpandedUser(isExpanded ? null : user.user_id)}>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <div className="card-avatar" style={{ width: 36, height: 36, fontSize: '0.85rem', flexShrink: 0 }}>
                                      {user.name ? user.name[0].toUpperCase() : 'U'}
                                    </div>
                                    <div>
                                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{user.name || 'Anonymous'}</div>
                                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{user.user_id}</div>
                                    </div>
                                  </div>
                                </td>
                                <td style={{ fontWeight: 600 }}>{user.phone || '—'}</td>
                                <td>
                                  <div style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
                                    borderRadius: 20, padding: '4px 12px', fontSize: '0.78rem', fontWeight: 700, color: '#92400e'
                                  }}>
                                    <span>{stage.icon || '⏸'}</span>
                                    {STAGE_LABEL_MAP[user.last_event] || user.last_event}
                                  </div>
                                </td>
                                <td>
                                  <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f59e0b' }}>
                                    {user.cart_items || 0}
                                  </span>
                                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 4 }}>items</span>
                                </td>
                                <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{fmtTime(user.last_at)}</td>
                                <td>
                                  <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                    Journey
                                  </button>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr>
                                  <td colSpan={6} style={{ background: 'rgba(99,102,241,0.03)', padding: '16px 24px' }}>
                                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12, fontWeight: 600 }}>
                                      User journey for {user.name || user.user_id}:
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                                      {FUNNEL_STAGES.map((s, idx) => {
                                        const userStageIdx = FUNNEL_STAGES.findIndex(st => st.key === user.last_event);
                                        const reached = idx <= userStageIdx;
                                        return (
                                          <React.Fragment key={s.key}>
                                            <div style={{
                                              display: 'flex', alignItems: 'center', gap: 4,
                                              background: reached ? s.color : 'var(--border-color)',
                                              color: reached ? '#fff' : 'var(--text-muted)',
                                              borderRadius: 20, padding: '5px 12px', fontSize: '0.75rem', fontWeight: 700,
                                              opacity: reached ? 1 : 0.45,
                                              transition: 'all 0.2s'
                                            }}>
                                              <span>{s.icon}</span> {s.label}
                                            </div>
                                            {idx < FUNNEL_STAGES.length - 1 && (
                                              <ArrowRight size={14} color={idx < userStageIdx ? 'var(--text-muted)' : 'var(--border-color)'} />
                                            )}
                                          </React.Fragment>
                                        );
                                      })}
                                    </div>
                                    {stageIndex < FUNNEL_STAGES.length - 1 && (
                                      <div style={{
                                        marginTop: 12, padding: '10px 14px',
                                        background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
                                        borderRadius: 10, fontSize: '0.8rem', color: '#b91c1c', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8
                                      }}>
                                        <AlertTriangle size={14} />
                                        Dropped after &quot;<strong>{STAGE_LABEL_MAP[user.last_event] || user.last_event}</strong>&quot;.
                                        Next expected step was <strong>{FUNNEL_STAGES[stageIndex + 1]?.label || '—'}</strong>.
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
