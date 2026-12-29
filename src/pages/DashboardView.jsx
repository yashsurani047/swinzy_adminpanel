import React, { useMemo } from 'react';
import {
  ShoppingBag,
  Utensils,
  Store,
  MapPin,
  RefreshCw,
  Check,
  X,
  Users,
  Bike,
  Wallet,
  Calendar,
  Activity,
  ArrowUpRight,
  Award,
  ShieldCheck
} from 'lucide-react';
import StatusBadge from '../components/ui/StatusBadge';
import RevenueAnalyticsChart from '../components/dashboard/RevenueAnalyticsChart';
import FunnelSummaryCard from '../components/dashboard/FunnelSummaryCard';

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

export default function DashboardView({
  adminUser,
  stats = {},
  orders = [],
  vendors = [],
  customers = [],
  addressRequests = [],
  pendingAddressCount = 0,
  pendingDocCount = 0,
  onRefresh,
  setActiveTab,
  onOpenHelpDesk = null,
  handleAddressRequestAction
}) {
  const topCustomers = useMemo(() => {
    return [...customers]
      .sort((a, b) => (parseFloat(b.total_spent) || 0) - (parseFloat(a.total_spent) || 0))
      .slice(0, 5);
  }, [customers]);

  const topVendors = useMemo(() => {
    return [...vendors]
      .sort((a, b) => (parseFloat(b.total_earnings) || 0) - (parseFloat(a.total_earnings) || 0))
      .slice(0, 5);
  }, [vendors]);

  const kpiCards = [
    {
      label: 'Total Consumers',
      value: (stats.totalUsers || 0).toLocaleString('en-IN'),
      sub: `${stats.verifiedUsers || 0} verified • ${stats.payingUsers || 0} paying`,
      icon: Users,
      accent: '#6366f1',
      bg: 'rgba(99, 102, 241, 0.12)',
      tab: 'customers'
    },
    {
      label: 'Consumer Spend (Gross)',
      value: formatCurrency(stats.totalUserSpend || stats.totalRevenue),
      sub: `Avg ${formatCurrency(stats.avgSpendPerUser)} / user • ${formatCurrency(stats.avgOrderValue)} AOV`,
      icon: Wallet,
      accent: '#10b981',
      bg: 'rgba(16, 185, 129, 0.12)',
      tab: 'user_analytics'
    },
    {
      label: 'Total Vendors',
      value: (stats.totalVendors || 0).toLocaleString('en-IN'),
      sub: `${stats.activeVendors || 0} active • ${stats.verifiedVendors || 0} verified (${stats.tiffinVendors || 0} Tiffin, ${stats.diningVendors || 0} Dining)`,
      icon: Store,
      accent: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.12)',
      tab: 'vendors'
    },
    {
      label: 'Total Riders / Fleet',
      value: (stats.totalRiders || 0).toLocaleString('en-IN'),
      sub: `${stats.activeRiders || 0} active fleet • ${stats.onDutyRiders || 0} out for delivery`,
      icon: Bike,
      accent: '#0ea5e9',
      bg: 'rgba(14, 165, 233, 0.12)',
      tab: 'user_analytics'
    },
    {
      label: 'Portal Commission (13%)',
      value: formatCurrency(stats.portalCommissionFromVendors ?? stats.portalCommissionAmount ?? 0),
      sub: `13% fee on ${formatCurrency(stats.totalVendorEarnings || stats.totalRevenue)} gross`,
      icon: Award,
      accent: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.12)',
      tab: 'user_analytics'
    },
    {
      label: 'Net Earned (After 13%)',
      value: formatCurrency(stats.netVendorEarningsAfterCommission ?? stats.netRevenueAfterCommission ?? 0),
      sub: `87% partner payout • Wallet: ${formatCurrency(stats.totalVendorWalletBalance)}`,
      icon: ShoppingBag,
      accent: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.12)',
      tab: 'user_analytics'
    },
    {
      label: 'Active Subscriptions',
      value: (stats.activeSubscriptions || 0).toLocaleString('en-IN'),
      sub: `${stats.totalSubscriptions || 0} total • ${formatCurrency(stats.subscriptionRevenue)} value`,
      icon: Calendar,
      accent: '#14b8a6',
      bg: 'rgba(20, 184, 166, 0.12)',
      tab: 'subscriptions'
    },
    {
      label: 'Menu & Approvals',
      value: (stats.totalItems || 0).toLocaleString('en-IN'),
      sub: `${stats.verifiedItems || 0} live items • ${pendingAddressCount + pendingDocCount} pending reviews`,
      icon: Utensils,
      accent: '#f97316',
      bg: 'rgba(249, 115, 22, 0.12)',
      tab: pendingAddressCount > 0 ? 'address_requests' : 'menu'
    },
  ];

  return (
    <div>
      {/* Executive Hero Banner */}
      <div className="hero-executive-banner">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(255, 255, 255, 0.14)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '0.72rem',
            fontWeight: '800',
            letterSpacing: '0.7px',
            textTransform: 'uppercase',
            marginBottom: '10px'
          }}>
            <ShieldCheck size={14} />
            <span>Global Platform Command</span>
          </div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: '800', margin: 0, lineHeight: 1.2 }}>
            Welcome back, {adminUser?.name || 'Super Admin'}
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: 'rgba(255,255,255,0.82)' }}>
            Live overview across {stats.activeCities || 0} active cities • {stats.approvedCityAdmins || 0} City Admins • {formatCurrency(stats.totalRevenue)} gross order volume
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
          <button
            type="button"
            onClick={() => setActiveTab('user_analytics')}
            style={{
              background: '#ffffff',
              color: '#312e81',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              boxShadow: '0 6px 18px rgba(15, 23, 42, 0.22)'
            }}
          >
            <Activity size={16} />
            <span>Deep Platform Analytics</span>
            <ArrowUpRight size={15} />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            style={{
              background: 'rgba(255, 255, 255, 0.14)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              padding: '10px 16px',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              backdropFilter: 'blur(8px)'
            }}
          >
            <RefreshCw size={15} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* Modern 8-Card Executive KPI Grid */}
      <div className="kpi-grid-modern">
        {kpiCards.map((card) => {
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
                  color: card.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Icon size={19} />
                </div>
              </div>
              <div className="stat-value" style={{ fontSize: '1.75rem' }}>{card.value}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 500 }}>{card.sub}</span>
                <ArrowUpRight size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Revenue & Orders Interactive Analytics Chart */}
      <RevenueAnalyticsChart
        orders={orders}
        stats={stats}
        title="Revenue & Order Analytics"
        subtitle="Real-time financial performance across Today, Week, Month, and Year"
      />

      {/* Top Spenders & Top Kitchens + Live Funnel */}
      <div className="analytics-two-col">
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div className="section-title">
            <span>Top Spending Customers</span>
            <button className="btn-secondary" style={{ fontSize: '0.78rem', padding: '5px 11px' }} onClick={() => setActiveTab('user_analytics')}>
              Full Spend Report
            </button>
          </div>
          {topCustomers.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No customer spending recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {topCustomers.map((u, idx) => (
                <div key={u.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: '#f8fafc',
                  border: '1px solid #f1f5f9'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span style={{
                      width: 24, height: 24, borderRadius: '8px',
                      background: idx === 0 ? '#fef3c7' : '#e2e8f0',
                      color: idx === 0 ? '#b45309' : '#475569',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 800, flexShrink: 0
                    }}>
                      {idx + 1}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {u.name || `User #${u.id}`}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {u.orders_count || 0} orders • {u.subscriptions_count || 0} active subs
                      </div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(u.total_spent)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-section" style={{ marginBottom: 0 }}>
          <div className="section-title">
            <span>Top Earning Kitchens & Vendors</span>
            <button className="btn-secondary" style={{ fontSize: '0.78rem', padding: '5px 11px' }} onClick={() => setActiveTab('vendors')}>
              All Vendors ({vendors.length})
            </button>
          </div>
          {topVendors.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No vendor earnings recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {topVendors.map((v, idx) => (
                <div key={v.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: '#f8fafc',
                  border: '1px solid #f1f5f9'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span style={{
                      width: 24, height: 24, borderRadius: '8px',
                      background: idx === 0 ? 'rgba(99,102,241,0.15)' : '#e2e8f0',
                      color: idx === 0 ? '#4f46e5' : '#475569',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 800, flexShrink: 0
                    }}>
                      {idx + 1}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {v.restaurant_name || v.kitchen_name || v.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {v.type || 'Tiffin'} • {v.city || 'Unassigned'} • {v.total_orders || 0} orders
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                      Net: {formatCurrency((parseFloat(v.total_earnings) || 0) * 0.87)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      Gross: {formatCurrency(v.total_earnings)} • 13% cut
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Order Funnel Drop-off Summary Card */}
      <FunnelSummaryCard
        onViewAnalytics={() => setActiveTab('user_analytics')}
        onOpenHelpDesk={() => (onOpenHelpDesk ? onOpenHelpDesk() : window.location.assign('/help-desk'))}
      />

      {/* Address Requests Widget */}
      <div style={{
        border: pendingAddressCount > 0 ? '2px solid #f59e0b' : '1px solid var(--border-color)',
        borderRadius: '16px',
        padding: '20px',
        background: pendingAddressCount > 0 ? 'linear-gradient(135deg, rgba(254, 243, 199, 0.35) 0%, rgba(255, 255, 255, 0.98) 100%)' : 'var(--card-bg)',
        boxShadow: pendingAddressCount > 0 ? '0 4px 16px rgba(245, 158, 11, 0.15)' : 'var(--card-shadow)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: '#fef3c7',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <MapPin size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-main)' }}>
                Address Change Requests
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Kitchen partners requesting location edit permissions
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{
              backgroundColor: pendingAddressCount > 0 ? '#ef4444' : '#10b981',
              color: '#ffffff',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.78rem',
              fontWeight: '700',
            }}>
              {pendingAddressCount} Pending
            </span>
            <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => setActiveTab('address_requests')}>
              View All ({addressRequests.length})
            </button>
          </div>
        </div>

        {addressRequests.filter(r => r.status === 'pending').length === 0 ? (
          <div style={{ padding: '18px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
            <Check size={22} color="#10b981" style={{ margin: '0 auto 6px auto', display: 'block' }} />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No pending address change requests right now. All vendor address update requests are settled!</span>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ minWidth: '180px' }}>Vendor / Kitchen</th>
                  <th style={{ minWidth: '240px' }}>Reason for Address Change</th>
                  <th style={{ minWidth: '150px' }}>Date Requested</th>
                  <th style={{ minWidth: '110px', textAlign: 'center' }}>Status</th>
                  <th style={{ minWidth: '170px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {addressRequests.filter(r => r.status === 'pending').slice(0, 5).map(req => (
                  <tr key={req.id} style={{ backgroundColor: 'rgba(254, 243, 199, 0.25)' }}>
                    <td>
                      <div style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '0.92rem' }}>{req.restaurant_name || req.vendor_name || 'Kitchen Partner'}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <span style={{ background: '#e2e8f0', color: '#475569', padding: '1px 6px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: '600' }}>
                          Vendor ID: {req.vendor_id}
                        </span>
                        {req.phone && <span>• {req.phone}</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '6px 10px',
                        fontSize: '0.84rem',
                        color: '#334155',
                        lineHeight: '1.4',
                        maxWidth: '300px',
                        wordBreak: 'break-word'
                      }}>
                        {req.reason || 'No reason specified'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: '500' }}>
                        {req.created_at ? new Date(req.created_at).toLocaleString('en-IN', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit'
                        }) : 'N/A'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <StatusBadge status="pending" text="PENDING" />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button
                          style={{
                            backgroundColor: '#10b981',
                            color: '#fff',
                            border: 'none',
                            padding: '6px 12px',
                            fontSize: '0.8rem',
                            fontWeight: '600',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          onClick={() => handleAddressRequestAction(req.id, 'approve')}
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          style={{
                            backgroundColor: '#ef4444',
                            color: '#fff',
                            border: 'none',
                            padding: '6px 12px',
                            fontSize: '0.8rem',
                            fontWeight: '600',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          onClick={() => handleAddressRequestAction(req.id, 'reject')}
                        >
                          <X size={14} /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dashboard Split Grid */}
      <div className="dashboard-grid">
        <div className="card-section">
          <div className="section-title">
            <span>Recent Orders</span>
            <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => setActiveTab('orders')}>View All</button>
          </div>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map(order => (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 'bold' }}>#{order.id}</td>
                    <td>{order.user_name || 'System User'}</td>
                    <td>{order.payment_method || 'Online'}</td>
                    <td>
                      <StatusBadge status={order.order_status} />
                    </td>
                    <td style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(order.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-section">
          <div className="section-title">
            <span>Kitchen Partners</span>
            <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => setActiveTab('vendors')}>View All</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {vendors.slice(0, 5).map(vendor => (
              <div key={vendor.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                  <div className="card-avatar" style={{ width: '38px', height: '38px', fontSize: '0.9rem', flexShrink: 0 }}>
                    {(vendor.restaurant_name || vendor.name || 'K')[0].toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ fontSize: '0.92rem', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {vendor.restaurant_name || vendor.kitchen_name || vendor.name}
                    </h4>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {vendor.city || 'Unassigned'} • {vendor.type || 'Tiffin'}
                    </p>
                  </div>
                </div>
                <StatusBadge status={vendor.is_active ? 'active' : 'inactive'} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
