import React, { useState, useMemo } from 'react';
import { RefreshCw, LayoutGrid, List, Calendar, UserCheck } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import StatusBadge from '../components/ui/StatusBadge';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function SubscriptionsView({
  subscriptions = [],
  citiesList = [],
  vendors = [],
  searchQuery = '',
  onRefresh,
  setSelectedSubscription,
  cityScope = null
}) {
  const [viewMode, setViewMode] = useState('list');
  const [subStatusFilter, setSubStatusFilter] = useState('all');
  const [selectedCity, setSelectedCity] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const availableCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [subscriptions, vendors]);
  }, [citiesList, subscriptions, vendors]);

  const vendorCityMap = useMemo(() => {
    const map = new Map();
    vendors.forEach(v => {
      if (v.id) map.set(v.id.toString(), v.city || '');
      if (v.kitchen_name) map.set(v.kitchen_name.toLowerCase(), v.city || '');
      if (v.restaurant_name) map.set(v.restaurant_name.toLowerCase(), v.city || '');
      if (v.name) map.set(v.name.toLowerCase(), v.city || '');
    });
    return map;
  }, [vendors]);

  const filteredSubscriptions = useMemo(() => {
    return subscriptions
      .filter(s => subStatusFilter === 'all' || s.status === subStatusFilter)
      .filter(s => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
          (s.item_name && s.item_name.toLowerCase().includes(q)) ||
          (s.user_name && s.user_name.toLowerCase().includes(q)) ||
          (s.kitchen_name && s.kitchen_name.toLowerCase().includes(q)) ||
          (s.id && s.id.toString().includes(q))
        );
      })
      .filter(s => {
        if (cityScope) return true;
        const subCity = s.delivery_city || s.city ||
          vendorCityMap.get((s.vendor_id || s.kitchen_id || '').toString()) ||
          vendorCityMap.get((s.kitchen_name || '').toLowerCase()) ||
          '';

        return selectedCity === 'All' ||
          (subCity && subCity.toLowerCase() === selectedCity.toLowerCase()) ||
          (s.delivery_address && s.delivery_address.toLowerCase().includes(selectedCity.toLowerCase()));
      });
  }, [subscriptions, subStatusFilter, searchQuery, selectedCity, cityScope, vendorCityMap]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [subStatusFilter, selectedCity, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredSubscriptions.length / pageSize) || 1;
  const paginatedSubscriptions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSubscriptions.slice(start, start + pageSize);
  }, [filteredSubscriptions, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <div className="page-title" style={{ flex: '1 1 260px' }}>
          <h2>{cityScope ? `${cityScope} Meal Subscriptions` : 'Consumer Subscriptions'}</h2>
          <p>
            {cityScope
              ? `Track active, paused, and upcoming daily meal plans for consumers in ${cityScope}.`
              : 'View all consumer meal plans, consumer & kitchen photos, duration, and subscription earnings.'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <button
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                background: viewMode === 'grid' ? '#ffffff' : 'transparent',
                color: viewMode === 'grid' ? 'var(--primary-color)' : 'var(--text-muted)',
                boxShadow: viewMode === 'grid' ? 'var(--shadow-sm)' : 'none',
                transition: 'all 0.2s ease',
              }}
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid size={16} />
              <span>Grid</span>
            </button>
            <button
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                background: viewMode === 'list' ? '#ffffff' : 'transparent',
                color: viewMode === 'list' ? 'var(--primary-color)' : 'var(--text-muted)',
                boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none',
                transition: 'all 0.2s ease',
              }}
              onClick={() => setViewMode('list')}
            >
              <List size={16} />
              <span>List</span>
            </button>
          </div>
          <button className="btn-refresh" onClick={onRefresh} style={{ whiteSpace: 'nowrap' }}>
            <RefreshCw size={16} />
            <span>Sync Subscriptions</span>
          </button>
        </div>
      </div>

      {/* Top Stats Cards for Subscriptions */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
            <Calendar size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-title">Total Subscriptions</span>
            <span className="stat-value">{subscriptions.length}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
            <UserCheck size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-title">Active Consumers</span>
            <span className="stat-value">
              {subscriptions.filter(s => s.status === 'active').length}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <span style={{ fontSize: '1.4rem', fontWeight: '800', lineHeight: 1 }}>₹</span>
          </div>
          <div className="stat-info">
            <span className="stat-title">Subscription Revenue</span>
            <span className="stat-value">
              ₹{subscriptions.reduce((acc, s) => acc + (parseFloat(s.total_amount) || 0), 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar: Status Filter Pills & City Wise Filter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['all', 'active', 'paused', 'completed', 'cancelled'].map(status => (
            <button
              key={status}
              onClick={() => setSubStatusFilter(status)}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: 'none',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                textTransform: 'capitalize',
                background: subStatusFilter === status ? 'var(--primary-color)' : '#e2e8f0',
                color: subStatusFilter === status ? '#ffffff' : 'var(--text-main)',
                transition: 'all 0.2s ease',
              }}
            >
              {status === 'all' ? 'All Subscriptions' : status}
            </button>
          ))}
        </div>

        {!cityScope && (
          <div className="filter-group" style={{ maxWidth: '240px', margin: 0 }}>
            <select
              value={selectedCity}
              onChange={e => setSelectedCity(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: '600' }}
            >
              <option value="All">All Cities ({availableCities.length})</option>
              {availableCities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {filteredSubscriptions.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '40vh', gap: '12px' }}>
          <Calendar size={48} color="var(--text-muted)" style={{ opacity: 0.5 }} />
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', fontWeight: '700' }}>No Subscriptions Found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No consumer subscriptions match the current filter or search query.</p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="card-section" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ minWidth: '90px' }}>Plan ID</th>
                  <th style={{ minWidth: '180px' }}>Consumer</th>
                  <th style={{ minWidth: '180px' }}>Kitchen Partner</th>
                  <th style={{ minWidth: '160px' }}>Menu Item</th>
                  <th style={{ minWidth: '150px' }}>Duration & Dates</th>
                  <th style={{ minWidth: '120px' }}>Total Amount</th>
                  <th style={{ minWidth: '140px' }}>Payment Status</th>
                  <th style={{ minWidth: '110px' }}>Status</th>
                  <th style={{ minWidth: '100px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedSubscriptions.map(sub => (
                  <tr key={sub.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedSubscription(sub)}>
                    <td style={{ fontWeight: 'bold' }}>#{sub.id}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {sub.user_profile_image ? (
                          <img
                            src={sub.user_profile_image}
                            alt={sub.user_name}
                            style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #bbf7d0' }}
                          />
                        ) : (
                          <div className="card-avatar" style={{ width: '36px', height: '36px', fontSize: '0.9rem' }}>
                            {sub.user_name ? sub.user_name[0].toUpperCase() : 'U'}
                          </div>
                        )}
                        <div style={{ fontSize: '0.85rem' }}>
                          <div style={{ fontWeight: '700' }}>{sub.user_name}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{sub.user_phone || 'N/A'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {sub.kitchen_profile_image ? (
                          <img
                            src={sub.kitchen_profile_image}
                            alt={sub.kitchen_name}
                            style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--primary-light)' }}
                          />
                        ) : (
                          <div className="card-avatar" style={{ width: '36px', height: '36px', fontSize: '0.9rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
                            🍳
                          </div>
                        )}
                        <div style={{ fontSize: '0.85rem' }}>
                          <div style={{ fontWeight: '700', color: 'var(--primary-color)' }}>{sub.kitchen_name}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{sub.vendor_name || 'Partner'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                      {sub.item_name}
                      <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>
                        Meal: {sub.meal_type}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>
                      <div style={{ fontWeight: '600' }}>{sub.total_days || sub.total_meals} Days</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub.start_date || 'N/A'} - {sub.end_date || 'N/A'}</div>
                    </td>
                    <td>
                      <span style={{ fontWeight: '800', color: 'var(--primary-color)', fontSize: '0.95rem' }}>
                        ₹{sub.total_amount?.toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.75rem', fontWeight: '700', color: sub.payment_status === 'paid' ? '#16a34a' : '#d97706', background: sub.payment_status === 'paid' ? '#f0fdf4' : '#fefbeb', padding: '4px 8px', borderRadius: '6px' }}>
                        {sub.payment_status?.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={sub.status} />
                    </td>
                    <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                      <button
                        className="btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                        onClick={() => setSelectedSubscription(sub)}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={filteredSubscriptions.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      ) : (
        <div>
          {paginatedSubscriptions.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              background: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px dashed var(--border-color)',
              margin: '10px 0 24px'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'rgba(234, 88, 12, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px'
              }}>
                <Calendar size={28} color="#ea580c" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)', fontWeight: '800' }}>
                No Subscriptions in {cityScope || 'this view'}
              </h3>
              <p style={{ margin: '8px auto 0', color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '440px', lineHeight: '1.5' }}>
                {cityScope
                  ? `No consumers currently have active meal plan subscriptions in ${cityScope}.`
                  : 'No subscription records match your filter criteria.'}
              </p>
            </div>
          ) : (
            <div className="card-grid">
              {paginatedSubscriptions.map(sub => (
                <div key={sub.id} className="vendor-card" onClick={() => setSelectedSubscription(sub)} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontWeight: '800', color: 'var(--primary-color)' }}>#{sub.id}</span>
                    <StatusBadge status={sub.status} />
                  </div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '4px' }}>{sub.item_name}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '12px' }}>Consumer: {sub.user_name}</p>

                  <div className="card-details" style={{ fontSize: '0.85rem' }}>
                    <div className="detail-row">
                      <span>Kitchen:</span>
                      <span style={{ fontWeight: '600' }}>{sub.kitchen_name}</span>
                    </div>
                    <div className="detail-row">
                      <span>Duration:</span>
                      <span>{sub.total_days || sub.total_meals} Days</span>
                    </div>
                    <div className="detail-row">
                      <span>Amount:</span>
                      <span style={{ fontWeight: '800', color: 'var(--primary-color)' }}>₹{sub.total_amount?.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredSubscriptions.length > pageSize && (
            <div style={{ marginTop: '20px' }}>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredSubscriptions.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
