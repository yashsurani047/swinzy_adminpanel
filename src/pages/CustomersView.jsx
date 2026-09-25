import React, { useState, useMemo } from 'react';
import { RefreshCw, LayoutGrid, List, Phone, Users } from 'lucide-react';
import Pagination from '../components/ui/Pagination';

import StatusBadge from '../components/ui/StatusBadge';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function CustomersView({
  customers = [],
  orders = [],
  citiesList = [],
  searchQuery = '',
  onRefresh,
  cityScope = null
}) {
  const [viewMode, setViewMode] = useState('list');
  const [selectedCity, setSelectedCity] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const availableCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [orders]);
  }, [citiesList, orders]);

  const customerCityMap = useMemo(() => {
    const map = new Map();
    orders.forEach(o => {
      const city = o.delivery_city || '';
      if (city && city !== 'N/A') {
        if (o.user_id) map.set(o.user_id.toString(), city);
        if (o.user_phone) map.set(o.user_phone, city);
        if (o.customer_phone) map.set(o.customer_phone, city);
        if (o.user_name) map.set(o.user_name.toLowerCase(), city);
      }
    });
    return map;
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery ||
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q));

      if (cityScope) {
        return matchesSearch;
      }

      const customerCity = c.city ||
        customerCityMap.get(c.id?.toString()) ||
        customerCityMap.get(c.phone) ||
        customerCityMap.get(c.name?.toLowerCase()) ||
        '';

      const matchesCity = selectedCity === 'All' ||
        (customerCity && customerCity.toLowerCase() === selectedCity.toLowerCase()) ||
        (c.address && c.address.toLowerCase().includes(selectedCity.toLowerCase())) ||
        (c.city && c.city.toLowerCase() === selectedCity.toLowerCase());

      return matchesSearch && matchesCity;
    });
  }, [customers, searchQuery, selectedCity, cityScope, customerCityMap]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedCity, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredCustomers.length / pageSize) || 1;
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>{cityScope ? `${cityScope} Active Customers` : 'Customer Management'}</h2>
          <p>
            {cityScope
              ? `View consumer accounts, spending history, and orders placed in ${cityScope}.`
              : 'View registered clients, customer photos, contact channels, and spending analytics.'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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
          <button className="btn-refresh" onClick={onRefresh}>
            <RefreshCw size={16} />
            <span>Sync Clients</span>
          </button>
        </div>
      </div>

      {!cityScope && (
        <div className="filters-container" style={{ marginBottom: '20px' }}>
          <div className="filter-group" style={{ maxWidth: '250px' }}>
            <label>City Wise Filter</label>
            <select value={selectedCity} onChange={e => setSelectedCity(e.target.value)}>
              <option value="All">All Cities ({availableCities.length})</option>
              {availableCities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {viewMode === 'list' ? (
        <div className="card-section" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ minWidth: '70px' }}>Photo</th>
                  <th style={{ minWidth: '180px' }}>Customer Name</th>
                  <th style={{ minWidth: '140px' }}>Phone Number</th>
                  <th style={{ minWidth: '200px' }}>Email Address</th>
                  <th style={{ minWidth: '120px' }}>Total Spent</th>
                  <th style={{ minWidth: '110px' }}>Total Orders</th>
                  <th style={{ minWidth: '150px' }}>Active Subscriptions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  paginatedCustomers.map(customer => (
                    <tr key={customer.id}>
                      <td>
                        {customer.profile_image ? (
                          <img
                            src={customer.profile_image}
                            alt={customer.name}
                            style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #bbf7d0' }}
                          />
                        ) : (
                          <div className="card-avatar" style={{ width: '42px', height: '42px', fontSize: '1.1rem' }}>
                            {customer.name ? customer.name[0].toUpperCase() : 'C'}
                          </div>
                        )}
                      </td>
                      <td style={{ fontWeight: '700', fontSize: '0.95rem' }}>{customer.name || 'Anonymous User'}</td>
                      <td style={{ fontWeight: '600' }}>📞 {customer.phone || 'N/A'}</td>
                      <td>{customer.email || 'No email registered'}</td>
                      <td>
                        <span style={{
                          background: '#f0fdf4',
                          color: '#15803d',
                          border: '1px solid #bbf7d0',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontWeight: '800',
                          fontSize: '0.9rem',
                          display: 'inline-block'
                        }}>
                          ₹{customer.total_spent?.toLocaleString('en-IN') || 0}
                        </span>
                      </td>
                      <td style={{ fontWeight: '700' }}>{customer.orders_count || 0}</td>
                      <td style={{ fontWeight: '700' }}>{customer.subscriptions_count || 0}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={filteredCustomers.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      ) : (
        <div>
          {paginatedCustomers.length === 0 ? (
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
                <Users size={28} color="#ea580c" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)', fontWeight: '800' }}>
                No Customers in {cityScope || 'this view'}
              </h3>
              <p style={{ margin: '8px auto 0', color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '440px', lineHeight: '1.5' }}>
                {cityScope
                  ? `No clients have ordered from kitchens located in ${cityScope} yet.`
                  : 'No customer accounts match your current search query.'}
              </p>
            </div>
          ) : (
            <div className="card-grid">
              {paginatedCustomers.map(customer => (
                <div key={customer.id} className="customer-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="card-header-main" style={{ marginBottom: '0' }}>
                    {customer.profile_image ? (
                      <img
                        src={customer.profile_image}
                        alt={customer.name}
                        style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #bbf7d0' }}
                      />
                    ) : (
                      <div className="card-avatar">
                        {customer.name ? customer.name[0].toUpperCase() : 'C'}
                      </div>
                    )}
                    <div className="card-title-info">
                      <h3>{customer.name || 'Anonymous User'}</h3>
                      <p>{customer.email || 'No email registered'}</p>
                    </div>
                  </div>
                  <div className="card-details" style={{ fontSize: '0.85rem' }}>
                    <div className="detail-row">
                      <Phone size={14} />
                      <span>{customer.phone || 'N/A'}</span>
                    </div>
                  </div>
                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '8px 10px', borderRadius: '8px' }}>
                      <span style={{ fontSize: '0.65rem', color: '#166534', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Total Spent</span>
                      <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#15803d' }}>₹{customer.total_spent?.toLocaleString('en-IN') || 0}</span>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '8px 10px', borderRadius: '8px' }}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Orders</span>
                      <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-main)' }}>{customer.orders_count || 0}</span>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '8px 10px', borderRadius: '8px' }}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Active Subs</span>
                      <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-main)' }}>{customer.subscriptions_count || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredCustomers.length > pageSize && (
            <div style={{ marginTop: '20px' }}>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredCustomers.length}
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
