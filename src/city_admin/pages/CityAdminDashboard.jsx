import React, { useMemo } from 'react';
import {
  ShoppingBag,
  Store,
  Utensils,
  ArrowRight,
  RefreshCw,
  Users,
  Bike,
  Wallet,
  Award,
  Activity,
  ArrowUpRight
} from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import RevenueAnalyticsChart from '../../components/dashboard/RevenueAnalyticsChart';
import FunnelSummaryCard from '../../components/dashboard/FunnelSummaryCard';

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

export default function CityAdminDashboard({
  currentCityAdmin,
  stats = {},
  orders = [],
  vendors = [],
  customers = [],
  onRefresh,
  setActiveTab,
  onOpenHelpDesk = null
}) {
  const cityLabel = currentCityAdmin?.city_name || 'City';

  const topVendors = useMemo(() => {
    return [...vendors]
      .sort((a, b) => (parseFloat(b.total_earnings) || 0) - (parseFloat(a.total_earnings) || 0))
      .slice(0, 5);
  }, [vendors]);

  const topConsumers = useMemo(() => {
    return [...customers]
      .sort((a, b) => (parseFloat(b.total_spent) || 0) - (parseFloat(a.total_spent) || 0))
      .slice(0, 5);
  }, [customers]);

  const cityKpiCards = [
    {
      label: 'City Vendors',
      value: (stats.totalVendors ?? vendors.length).toLocaleString('en-IN'),
      sub: `${stats.activeVendors || 0} active • ${stats.verifiedVendors || 0} verified (${stats.tiffinVendors || 0} Tiffin, ${stats.diningVendors || 0} Dining)`,
      icon: Store,
      color: '#ea580c',
      bg: 'rgba(234, 88, 12, 0.12)',
      tab: 'vendors'
    },
    {
      label: 'City Consumers',
      value: (stats.totalUsers ?? customers.length).toLocaleString('en-IN'),
      sub: `${stats.verifiedUsers || 0} verified • ${formatCurrency(stats.totalUserSpend || stats.totalRevenue)} spent`,
      icon: Users,
      color: '#6366f1',
      bg: 'rgba(99, 102, 241, 0.12)',
      tab: 'customers'
    },
    {
      label: 'City Riders / Fleet',
      value: (stats.totalRiders ?? 0).toLocaleString('en-IN'),
      sub: `${stats.activeRiders || 0} active • ${stats.onDutyRiders || 0} out for delivery`,
      icon: Bike,
      color: '#0ea5e9',
      bg: 'rgba(14, 165, 233, 0.12)',
      tab: 'user_analytics'
    },
    {
      label: 'Gross City Earnings',
      value: formatCurrency(stats.totalVendorEarnings ?? stats.totalRevenue ?? 0),
      sub: `${stats.totalOrders || 0} valid orders • AOV ${formatCurrency(stats.avgOrderValue || 0)}`,
      icon: Wallet,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.12)',
      tab: 'orders'
    },
    {
      label: 'Portal Commission (13%)',
      value: formatCurrency(stats.portalCommissionFromVendors ?? stats.portalCommissionAmount ?? 0),
      sub: '13% platform fee deducted',
      icon: Award,
      color: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.12)',
      tab: 'user_analytics'
    },
    {
      label: 'Net Earned (After 13%)',
      value: formatCurrency(stats.netVendorEarningsAfterCommission ?? stats.netRevenueAfterCommission ?? 0),
      sub: `87% net partner payout • Wallet: ${formatCurrency(stats.totalVendorWalletBalance || 0)}`,
      icon: ShoppingBag,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.12)',
      tab: 'user_analytics'
    },
    {
      label: 'Live Menu Items',
      value: (stats.totalItems || 0).toLocaleString('en-IN'),
      sub: `${stats.verifiedItems || 0} verified dishes in ${cityLabel}`,
      icon: Utensils,
      color: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.12)',
      tab: 'menu'
    }
  ];

  return (
    <div>
      {/* City Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #9a3412 0%, #c2410c 45%, #ea580c 100%)',
        color: '#ffffff',
        borderRadius: '20px',
        padding: '26px 28px',
        marginBottom: '24px',
        boxShadow: '0 14px 32px -10px rgba(234, 88, 12, 0.4)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <img
            src="/swinzy-logo.svg"
            alt="Swinzy Logo"
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '14px',
              boxShadow: '0 8px 18px rgba(0, 0, 0, 0.22)'
            }}
          />
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: '800', letterSpacing: '0.7px', textTransform: 'uppercase', opacity: 0.9 }}>
              AUTHORIZED CITY JURISDICTION
            </div>
            <h1 style={{ margin: '2px 0 0', fontSize: '1.75rem', fontWeight: '800', fontFamily: 'var(--font-heading)' }}>
              {cityLabel} City Operations
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', opacity: 0.95 }}>
              Admin: <strong>{currentCityAdmin?.name}</strong> • {currentCityAdmin?.role_title || 'City Admin'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveTab('user_analytics')}
            style={{
              background: '#ffffff',
              color: '#9a3412',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 15px',
              fontSize: '0.82rem',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Activity size={15} />
            <span>City Analytics & Personal Data</span>
            <ArrowUpRight size={14} />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            style={{
              background: 'rgba(255, 255, 255, 0.18)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '10px',
              padding: '9px 14px',
              fontSize: '0.82rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={14} />
            <span>Sync City Logs</span>
          </button>
        </div>
      </div>

      {/* City KPI Cards Grid */}
      <div className="kpi-grid-modern">
        {cityKpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="kpi-card-modern clickable"
              onClick={() => setActiveTab(card.tab)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="stat-title">{card.label}</span>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: '11px',
                  background: card.bg,
                  color: card.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Icon size={19} />
                </div>
              </div>
              <div className="stat-value" style={{ fontSize: '1.65rem' }}>{card.value}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 500 }}>{card.sub}</span>
                <ArrowUpRight size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* City Revenue & Orders Interactive Analytics Chart */}
      <RevenueAnalyticsChart
        orders={orders}
        stats={stats}
        title={`${cityLabel} Revenue & Order Analytics`}
        subtitle={`Real-time localized revenue & customer order frequency for ${cityLabel}`}
      />

      <FunnelSummaryCard
        cityScope={currentCityAdmin?.city_name || null}
        onViewAnalytics={() => setActiveTab('user_analytics')}
        onOpenHelpDesk={() => {
          if (onOpenHelpDesk) {
            onOpenHelpDesk();
          } else {
            const city = currentCityAdmin?.city_name
              ? `?city=${encodeURIComponent(currentCityAdmin.city_name)}`
              : '';
            window.location.assign(`https://swinzy-admin.vercel.app/help-desk${city}`);
          }
        }}
      />

      {/* Top Consumers & Top Kitchens with 13% Commission */}
      <div className="analytics-two-col">
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div className="section-title">
            <span>Consumers in {cityLabel} ({customers.length})</span>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.78rem', padding: '5px 11px' }}
              onClick={() => setActiveTab('user_analytics')}
            >
              Personal Data & Spend
            </button>
          </div>
          {topConsumers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No consumer activity recorded in {cityLabel} yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {topConsumers.map(c => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: '#f8fafc',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.84rem'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>{c.name || `User #${c.id}`}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      {c.phone || '—'} • {c.email || 'No email'} • {c.orders_count || 0} orders
                    </div>
                  </div>
                  <div style={{ fontWeight: '800', color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(c.total_spent || 0)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-section" style={{ marginBottom: 0 }}>
          <div className="section-title">
            <span>Vendors & Riders Net Earnings ({vendors.length})</span>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.78rem', padding: '5px 11px' }}
              onClick={() => setActiveTab('vendors')}
            >
              Manage Vendors <ArrowRight size={13} />
            </button>
          </div>
          {topVendors.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No kitchens registered in {cityLabel} yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {topVendors.map(v => {
                const gross = parseFloat(v.total_earnings) || 0;
                const net = gross * 0.87;
                return (
                  <div
                    key={v.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      background: '#f8fafc',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.84rem'
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>
                        {v.restaurant_name || v.kitchen_name || v.name}
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                        {v.name} • {v.phone || v.email} • {v.type || 'Tiffin'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: '800', color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                        Net: {formatCurrency(net)}
                      </div>
                      <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                        Gross: {formatCurrency(gross)} (13% cut)
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent City Orders */}
      <div className="card-section" style={{ marginTop: 24 }}>
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingBag size={18} color="#ea580c" />
            Recent Orders in {cityLabel}
          </span>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: '0.78rem', padding: '5px 11px' }}
            onClick={() => setActiveTab('orders')}
          >
            View All <ArrowRight size={13} />
          </button>
        </div>

        {orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No orders placed in {cityLabel} yet.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Consumer</th>
                  <th>Address</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map(o => (
                  <tr key={o.id}>
                    <td style={{ fontWeight: 700 }}>#{o.id}</td>
                    <td>{o.user_name || 'Customer'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{o.delivery_address || cityLabel}</td>
                    <td><StatusBadge status={o.order_status || 'pending'} /></td>
                    <td style={{ textAlign: 'right', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(o.total_amount || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
