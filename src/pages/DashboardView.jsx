import React from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Utensils,
  Store,
  MapPin,
  RefreshCw,
  Check,
  X
} from 'lucide-react';
import StatusBadge from '../components/ui/StatusBadge';
import RevenueAnalyticsChart from '../components/dashboard/RevenueAnalyticsChart';
import FunnelSummaryCard from '../components/dashboard/FunnelSummaryCard';

export default function DashboardView({
  adminUser,
  stats,
  orders = [],
  vendors = [],
  addressRequests = [],
  pendingAddressCount = 0,
  onRefresh,
  setActiveTab,
  handleAddressRequestAction
}) {
  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>Overview Dashboard</h2>
          <p>Welcome back, {adminUser?.name || 'Admin'}! Here's what's happening today.</p>
        </div>
        <button className="btn-refresh" onClick={onRefresh}>
          <RefreshCw size={16} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success)' }}>
            <span style={{ fontSize: '1.4rem', fontWeight: '800', lineHeight: 1 }}>₹</span>
          </div>
          <div className="stat-info">
            <span className="stat-title">Total Revenue</span>
            <span className="stat-value">₹{stats.totalRevenue.toFixed(2)}</span>
            <span className="stat-change up"><TrendingUp size={14} /> +12.5%</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--info)' }}>
            <ShoppingBag size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-title">Total Orders</span>
            <span className="stat-value">{stats.totalOrders}</span>
            <span className="stat-change up"><TrendingUp size={14} /> +8.2%</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
            <Utensils size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-title">Total Food Items</span>
            <span className="stat-value">{stats.totalItems}</span>
            <span className="stat-change up"><TrendingUp size={14} /> +4.1%</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <Store size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-title">Active Kitchens</span>
            <span className="stat-value">{stats.activeVendors}</span>
            <span className="stat-change up"><TrendingUp size={14} /> +10.0%</span>
          </div>
        </div>

        <div
          className="stat-card"
          style={{
            cursor: 'pointer',
            border: pendingAddressCount > 0 ? '2px solid #f59e0b' : '1px solid var(--border-color)',
            background: pendingAddressCount > 0 ? 'linear-gradient(135deg, rgba(254, 243, 199, 0.4) 0%, rgba(255, 255, 255, 1) 100%)' : undefined,
            boxShadow: pendingAddressCount > 0 ? '0 4px 14px rgba(245, 158, 11, 0.25)' : 'none',
            position: 'relative',
            transition: 'all 0.2s ease-in-out'
          }}
          onClick={() => setActiveTab('address_requests')}
        >
          {pendingAddressCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-8px',
              right: '-8px',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              fontSize: '0.75rem',
              fontWeight: 'bold',
              borderRadius: '50%',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)'
            }}>
              {pendingAddressCount}
            </span>
          )}
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#d97706' }}>
            <MapPin size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-title">Address Requests</span>
            <span className="stat-value" style={{ color: pendingAddressCount > 0 ? '#b45309' : 'inherit' }}>
              {pendingAddressCount} <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>Pending</span>
            </span>
            <span className="stat-change" style={{ color: pendingAddressCount > 0 ? '#d97706' : 'var(--text-muted)' }}>
              <TrendingUp size={14} /> {addressRequests.length} Total Requests
            </span>
          </div>
        </div>
      </div>

      {/* 📈 Revenue & Orders Interactive Analytics Chart */}
      <RevenueAnalyticsChart
        orders={orders}
        stats={stats}
        title="Revenue & Order Analytics"
        subtitle="Real-time financial performance across Today, Week, Month, and Year"
      />

      {/* 🔻 Order Funnel Drop-off Summary Card */}
      <FunnelSummaryCard onViewAnalytics={() => setActiveTab('user_analytics')} />

      {/* Address Requests Widget */}
      <div style={{
        border: pendingAddressCount > 0 ? '2px solid #f59e0b' : '1px solid var(--border-color)',
        borderRadius: '16px',
        padding: '20px',
        background: pendingAddressCount > 0 ? 'linear-gradient(135deg, rgba(254, 243, 199, 0.3) 0%, rgba(255, 255, 255, 0.95) 100%)' : 'var(--card-bg)',
        boxShadow: pendingAddressCount > 0 ? '0 4px 16px rgba(245, 158, 11, 0.15)' : 'var(--card-shadow)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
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
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-main)' }}>
                Address Change Requests
              </h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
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
              fontSize: '0.8rem',
              fontWeight: '600',
              boxShadow: pendingAddressCount > 0 ? '0 2px 8px rgba(239, 68, 68, 0.3)' : 'none'
            }}>
              {pendingAddressCount} Pending
            </span>
            <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => setActiveTab('address_requests')}>
              View All ({addressRequests.length})
            </button>
          </div>
        </div>

        {addressRequests.filter(r => r.status === 'pending').length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', background: 'rgba(255,255,255,0.6)', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
            <Check size={24} color="#10b981" style={{ margin: '0 auto 8px auto', display: 'block' }} />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No pending address change requests right now. All vendor address update requests are settled!</span>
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
                      <div style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '0.95rem' }}>{req.restaurant_name || req.vendor_name || 'Kitchen Partner'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <span style={{ background: '#e2e8f0', color: '#475569', padding: '1px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '600' }}>
                          Vendor ID: {req.vendor_id}
                        </span>
                        {req.phone && <span>• 📞 {req.phone}</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '6px 10px',
                        fontSize: '0.85rem',
                        color: '#334155',
                        lineHeight: '1.4',
                        maxWidth: '300px',
                        wordBreak: 'break-word'
                      }}>
                        {req.reason || 'No reason specified'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '500' }}>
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
                            gap: '4px',
                            boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)'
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
                            gap: '4px',
                            boxShadow: '0 2px 4px rgba(239, 68, 68, 0.2)'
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
                {orders.slice(0, 5).map(order => (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 'bold' }}>#{order.id}</td>
                    <td>{order.user_name || 'System User'}</td>
                    <td>{order.payment_method || 'Online'}</td>
                    <td>
                      <StatusBadge status={order.order_status} />
                    </td>
                    <td>₹{order.total_amount}</td>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {vendors.slice(0, 4).map(vendor => (
              <div key={vendor.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="card-avatar" style={{ width: '38px', height: '38px', fontSize: '0.9rem' }}>
                    {vendor.name ? vendor.name[0].toUpperCase() : 'K'}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '600' }}>{vendor.kitchen_name || vendor.name}</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{vendor.email}</p>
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
