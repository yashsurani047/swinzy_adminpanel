import React, { useState, useMemo } from 'react';
import { RefreshCw, LayoutGrid, List, Utensils } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import StatusBadge from '../components/ui/StatusBadge';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function MenuManagementView({
  items = [],
  vendors = [],
  citiesList = [],
  searchQuery = '',
  onRefresh,
  handleToggleItemVerification,
  setSelectedItem,
  cityScope = null
}) {
  const [viewMode, setViewMode] = useState('grid');
  const [selectedCity, setSelectedCity] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const availableCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [vendors]);
  }, [citiesList, vendors]);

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

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const title = (item.item_name || item.name || '').toLowerCase();
      const kitchen = (item.restaurant_name || '').toLowerCase();
      const query = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || title.includes(query) || kitchen.includes(query);

      if (cityScope) {
        return matchesSearch;
      }

      const itemCity = item.city ||
        vendorCityMap.get((item.vendor_id || item.restaurant_id || '').toString()) ||
        vendorCityMap.get((item.restaurant_name || '').toLowerCase()) ||
        '';

      const matchesCity = selectedCity === 'All' ||
        (itemCity && itemCity.toLowerCase() === selectedCity.toLowerCase()) ||
        (item.restaurant_address && item.restaurant_address.toLowerCase().includes(selectedCity.toLowerCase()));

      return matchesSearch && matchesCity;
    });
  }, [items, searchQuery, selectedCity, cityScope, vendorCityMap]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedCity, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredItems.length / pageSize) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>{cityScope ? `${cityScope} Menu Catalog` : 'Menu Items Catalog'}</h2>
          <p>
            {cityScope
              ? `Manage and verify food dish listings from approved kitchens operating in ${cityScope}.`
              : 'Verify menu listings, edit ingredients, and approve kitchen items across all partners.'}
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
            <span>Reload Catalog</span>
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
                  <th style={{ minWidth: '200px' }}>Item Name & Kitchen</th>
                  <th style={{ minWidth: '150px' }}>Category & Meal</th>
                  <th style={{ minWidth: '130px' }}>Price & Discount</th>
                  <th style={{ minWidth: '160px' }}>Services & Window</th>
                  <th style={{ minWidth: '120px' }}>Verified Badge</th>
                  <th style={{ minWidth: '120px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map(item => {
                  const title = item.item_name || item.name || 'Unnamed Item';
                  const cats = item.category || (Array.isArray(item.dietary_categories) && item.dietary_categories.length > 0 ? item.dietary_categories.join(', ') : item.meal_type || 'General');
                  return (
                    <tr key={item.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedItem(item)}>
                      <td>
                        {item.photos && item.photos.length > 0 ? (
                          <img
                            src={item.photos[0]}
                            alt={title}
                            style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border-color)' }}
                          />
                        ) : (
                          <div className="card-avatar" style={{ width: '48px', height: '48px', fontSize: '1.2rem', borderRadius: '8px' }}>
                            🍱
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <span style={{ fontWeight: '800', color: 'var(--text-main)', fontSize: '1rem' }}>
                            {title}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: '700' }}>
                            🍳 {item.restaurant_name || 'Kitchen Partner'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ background: 'var(--primary-light)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700', width: 'fit-content', textTransform: 'capitalize' }}>
                            {item.meal_type || 'Meal'}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                            {cats}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ fontWeight: '800', color: 'var(--primary-color)', fontSize: '1rem' }}>
                            ₹{item.price}
                          </span>
                          {item.discount_price && (() => {
                            const base = parseFloat(item.price) || 0;
                            const disc = parseFloat(item.discount_price) || 0;
                            let pct = 0;
                            if (base > 0 && disc > 0 && disc < base) {
                              const calc = ((base - disc) / base) * 100;
                              pct = Number.isInteger(calc) ? calc : parseFloat(calc.toFixed(1));
                            } else if (item.discount_percentage) {
                              const parsed = parseFloat(item.discount_percentage);
                              pct = Number.isInteger(parsed) ? parsed : parseFloat(parsed.toFixed(1));
                            }
                            return (
                              <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: '700' }}>
                                ₹{item.discount_price} ({pct}% OFF)
                              </span>
                            );
                          })()}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.75rem' }}>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            {item.is_delivery && <span style={{ background: '#eff6ff', color: '#2563eb', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>Delivery</span>}
                            {item.is_pickup && <span style={{ background: '#fefbeb', color: '#d97706', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>Pickup</span>}
                            {item.is_subscribable && <span style={{ background: '#f0fdf4', color: '#16a34a', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>Subscribable</span>}
                          </div>
                          {(item.booking_opens_at || item.booking_closes_at) && (
                            <span style={{ color: 'var(--text-muted)' }}>
                              ⏰ {item.booking_opens_at || ''} - {item.booking_closes_at || ''}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={item.is_verified ? 'true' : 'false'} text={item.is_verified ? 'Approved' : 'Pending'} />
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={item.is_verified || false}
                            onChange={() => handleToggleItemVerification(item.id, item.is_verified)}
                            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                          />
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                            onClick={() => setSelectedItem(item)}
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No menu items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={filteredItems.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      ) : (
        <div>
          {paginatedItems.length === 0 ? (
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
                <Utensils size={28} color="#ea580c" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)', fontWeight: '800' }}>
                No Menu Items in {cityScope || 'this view'}
              </h3>
              <p style={{ margin: '8px auto 0', color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '440px', lineHeight: '1.5' }}>
                {cityScope
                  ? `No dishes have been cataloged from kitchens in ${cityScope} yet.`
                  : 'No menu items found matching the current search query.'}
              </p>
            </div>
          ) : (
            <div className="card-grid">
              {paginatedItems.map(item => {
                const title = item.item_name || item.name || 'Unnamed Item';
                const cats = item.category || (Array.isArray(item.dietary_categories) && item.dietary_categories.length > 0 ? item.dietary_categories.join(', ') : item.meal_type || 'General');
                return (
                  <div
                    key={item.id}
                    className="menu-card"
                    onClick={() => setSelectedItem(item)}
                  >
                    <div className="menu-image-container">
                      {item.photos && item.photos.length > 0 ? (
                        <img
                          src={item.photos[0]}
                          alt={title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div className="menu-image-placeholder">
                          <Utensils size={32} color="var(--text-muted)" />
                          <span>Image not uploaded</span>
                        </div>
                      )}
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: '800' }}>{title}</h3>
                        <span style={{ fontSize: '0.75rem', background: 'var(--primary-light)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700', textTransform: 'capitalize' }}>
                          {item.meal_type || 'Meal'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: '700', marginBottom: '2px' }}>
                        🍳 {item.restaurant_name || 'Kitchen Partner'}
                      </p>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Categories: {cats}
                      </p>
                    </div>

                    <div className="card-actions" onClick={e => e.stopPropagation()}>
                      <div>
                        <span className="menu-price">₹{item.price}</span>
                        {item.discount_price && (
                          <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: '700', marginLeft: '6px' }}>
                            (₹{item.discount_price})
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Approved</span>
                        <input
                          type="checkbox"
                          checked={item.is_verified || false}
                          onChange={() => handleToggleItemVerification(item.id, item.is_verified)}
                          style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filteredItems.length > pageSize && (
            <div style={{ marginTop: '20px' }}>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredItems.length}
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
