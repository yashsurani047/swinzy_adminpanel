import React from 'react';
import {
  ShoppingBag,
  Store,
  Utensils,

  ArrowRight,
  RefreshCw
} from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import RevenueAnalyticsChart from '../../components/dashboard/RevenueAnalyticsChart';

export default function CityAdminDashboard({
  currentCityAdmin,
  stats,
  orders = [],
  vendors = [],
  addressRequests = [],
  onRefresh,
  setActiveTab,
  handleAddressRequestAction
}) {
  return (
    <div>
      {/* City Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)',
        color: '#ffffff',
        borderRadius: '16px',
        padding: '24px 28px',
        marginBottom: '24px',
        boxShadow: '0 8px 24px rgba(234, 88, 12, 0.25)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            background: 'rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            fontWeight: '800'
          }}>
            📍
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: '800', letterSpacing: '0.6px', textTransform: 'uppercase', opacity: 0.9 }}>
              AUTHORIZED CITY JURISDICTION
            </div>
            <h1 style={{ margin: '2px 0 0', fontSize: '1.8rem', fontWeight: '800' }}>
              {currentCityAdmin?.city_name} City Operations
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.9rem', opacity: 0.95 }}>
              Admin: <strong>{currentCityAdmin?.name}</strong> • Role: <strong>{currentCityAdmin?.role_title || 'City Admin'}</strong>
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={onRefresh}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '0.82rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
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
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div className="stats-card" style={{ padding: '18px 20px', borderLeft: '4px solid #ea580c' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)' }}>CITY REVENUE</span>
            <span style={{ fontSize: '1.2rem', fontWeight: '800', lineHeight: 1, color: '#ea580c' }}>₹</span>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-main)', marginTop: '4px' }}>
            ₹{stats.totalRevenue ? Number(stats.totalRevenue).toLocaleString() : '0'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#ea580c', fontWeight: '600', marginTop: '2px' }}>
            Delivered in {currentCityAdmin?.city_name}
          </div>
        </div>

        <div className="stats-card" style={{ padding: '18px 20px', borderLeft: '4px solid #3b82f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)' }}>CITY ORDERS</span>
            <ShoppingBag size={20} color="#3b82f6" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#3b82f6', marginTop: '4px' }}>
            {stats.totalOrders || orders.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            Active customer orders
          </div>
        </div>

        <div className="stats-card" style={{ padding: '18px 20px', borderLeft: '4px solid #16a34a' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)' }}>ACTIVE KITCHENS</span>
            <Store size={20} color="#16a34a" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#16a34a', marginTop: '4px' }}>
            {stats.activeVendors || vendors.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            Home chefs in {currentCityAdmin?.city_name}
          </div>
        </div>

        <div className="stats-card" style={{ padding: '18px 20px', borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)' }}>LIVE MENU ITEMS</span>
            <Utensils size={20} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#8b5cf6', marginTop: '4px' }}>
            {stats.totalItems || 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            Active verified dishes
          </div>
        </div>
      </div>

      {/* 📈 City Revenue & Orders Interactive Analytics Chart */}
      <RevenueAnalyticsChart
        orders={orders}
        stats={stats}
        title={`${currentCityAdmin?.city_name || 'City'} Revenue & Order Analytics`}
        subtitle={`Real-time localized revenue & customer order frequency for ${currentCityAdmin?.city_name || 'Jurisdiction'}`}
      />

      {/* Two Columns: Recent City Orders & City Address Requests */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>

        {/* Recent City Orders */}
        <div style={{ background: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingBag size={18} color="#ea580c" />
              <span>Recent Orders in {currentCityAdmin?.city_name}</span>
            </h3>
            <button
              onClick={() => setActiveTab('orders')}
              style={{ background: 'none', border: 'none', color: '#ea580c', fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              View All <ArrowRight size={13} />
            </button>
          </div>

          {orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No orders placed in {currentCityAdmin?.city_name} yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {orders.slice(0, 5).map(o => (
                <div
                  key={o.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: 'var(--bg-card-alt, #f8fafc)',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>
                      #{o.id} • {o.user_name || 'Customer'}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      {o.delivery_address || currentCityAdmin?.city_name}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: '800', color: 'var(--text-main)' }}>₹{o.total_amount || 0}</div>
                    <StatusBadge status={o.order_status || 'pending'} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* City Kitchens Summary */}
        <div style={{ background: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Store size={18} color="#ea580c" />
              <span>Kitchens in {currentCityAdmin?.city_name} ({vendors.length})</span>
            </h3>
            <button
              onClick={() => setActiveTab('vendors')}
              style={{ background: 'none', border: 'none', color: '#ea580c', fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              Manage Kitchens <ArrowRight size={13} />
            </button>
          </div>

          {vendors.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No kitchens registered in {currentCityAdmin?.city_name} yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {vendors.slice(0, 5).map(v => (
                <div
                  key={v.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: 'var(--bg-card-alt, #f8fafc)',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(234, 88, 12, 0.1)', color: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                      {v.kitchen_name ? v.kitchen_name[0] : 'K'}
                    </div>
                    <div>
                      <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>{v.kitchen_name || v.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{v.phone || v.email}</div>
                    </div>
                  </div>

                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: v.is_verified ? '#dcfce7' : '#fef3c7',
                    color: v.is_verified ? '#15803d' : '#b45309'
                  }}>
                    {v.is_verified ? 'VERIFIED' : 'PENDING KYC'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
