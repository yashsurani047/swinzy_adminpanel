import React, { useState, useMemo } from 'react';
import { RefreshCw, LayoutGrid, List, Mail, Phone, MapPin, Store } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import StatusBadge from '../components/ui/StatusBadge';
import { getAllAvailableCities } from '../utils/cityUtils';
import { computeCommissionBreakdown } from '../utils/analyticsUtils';

export default function VendorsView({
  vendors = [],
  citiesList = [],
  searchQuery = '',
  onRefresh,
  setSelectedVendor,
  cityScope = null
}) {
  const [viewMode, setViewMode] = useState('grid');
  const [selectedState, setSelectedState] = useState('All');
  const [selectedDistrict, setSelectedDistrict] = useState('All');
  const [selectedTaluka, setSelectedTaluka] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const uniqueStates = useMemo(() => Array.from(new Set(vendors.map(v => v.state).filter(Boolean))), [vendors]);
  const uniqueDistricts = useMemo(() => Array.from(new Set(vendors.map(v => v.district).filter(Boolean))), [vendors]);
  const uniqueTalukas = useMemo(() => Array.from(new Set(vendors.map(v => v.taluka).filter(Boolean))), [vendors]);
  const uniqueCities = useMemo(() => getAllAvailableCities(citiesList, [vendors]), [citiesList, vendors]);

  const filteredVendors = useMemo(() => {
    return vendors.filter(v => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery ||
        (v.name && v.name.toLowerCase().includes(q)) ||
        (v.kitchen_name && v.kitchen_name.toLowerCase().includes(q)) ||
        (v.restaurant_name && v.restaurant_name.toLowerCase().includes(q)) ||
        (v.email && v.email.toLowerCase().includes(q)) ||
        (v.phone && v.phone.includes(searchQuery));

      if (cityScope) {
        // In City Admin mode, data is already filtered by cityScope.
        return matchesSearch;
      }

      const matchesState = selectedState === 'All' || v.state === selectedState;
      const matchesDistrict = selectedDistrict === 'All' || v.district === selectedDistrict;
      const matchesTaluka = selectedTaluka === 'All' || v.taluka === selectedTaluka;
      const matchesCity = selectedCity === 'All' ||
        (v.city && v.city.toLowerCase() === selectedCity.toLowerCase()) ||
        (v.address && v.address.toLowerCase().includes(selectedCity.toLowerCase())) ||
        (v.restaurant_address && v.restaurant_address.toLowerCase().includes(selectedCity.toLowerCase()));

      return matchesSearch && matchesState && matchesDistrict && matchesTaluka && matchesCity;
    });
  }, [vendors, searchQuery, selectedState, selectedDistrict, selectedTaluka, selectedCity, cityScope]);

  // Reset page number on filter changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedState, selectedDistrict, selectedTaluka, selectedCity, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredVendors.length / pageSize) || 1;
  const paginatedVendors = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredVendors.slice(start, start + pageSize);
  }, [filteredVendors, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>{cityScope ? `${cityScope} Kitchens Management` : 'Vendors Management'}</h2>
          <p>
            {cityScope 
              ? `Manage local kitchens, live status, and orders exclusively operating within ${cityScope}.`
              : 'Verify kitchen profiles, track lifetime earnings, and control live status of kitchen partners.'}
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
              <span>Grid View</span>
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
              <span>List View</span>
            </button>
          </div>
          <button className="btn-refresh" onClick={onRefresh}>
            <RefreshCw size={16} />
            <span>Refresh Partners</span>
          </button>
        </div>
      </div>

      {cityScope ? (
        <div style={{
          background: 'rgba(234, 88, 12, 0.08)',
          border: '1px solid rgba(234, 88, 12, 0.25)',
          borderRadius: '10px',
          padding: '10px 16px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.86rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={16} color="#ea580c" />
            <span style={{ fontWeight: '800', color: '#c2410c' }}>
              📍 {cityScope} Territory Jurisdiction
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              • Showing kitchens licensed and delivering in {cityScope} ({filteredVendors.length} kitchens)
            </span>
          </div>
        </div>
      ) : (
        <div className="filters-container">
          <div className="filter-group">
            <label>State</label>
            <select value={selectedState} onChange={e => setSelectedState(e.target.value)}>
              <option value="All">All States</option>
              {uniqueStates.map(state => <option key={state} value={state}>{state}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>District</label>
            <select value={selectedDistrict} onChange={e => setSelectedDistrict(e.target.value)}>
              <option value="All">All Districts</option>
              {uniqueDistricts.map(dist => <option key={dist} value={dist}>{dist}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Taluka</label>
            <select value={selectedTaluka} onChange={e => setSelectedTaluka(e.target.value)}>
              <option value="All">All Talukas</option>
              {uniqueTalukas.map(taluka => <option key={taluka} value={taluka}>{taluka}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>City</label>
            <select value={selectedCity} onChange={e => setSelectedCity(e.target.value)}>
              <option value="All">All Cities ({uniqueCities.length})</option>
              {uniqueCities.map(city => <option key={city} value={city}>{city}</option>)}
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
                  <th style={{ minWidth: '220px' }}>Kitchen & Vendor Name</th>
                  <th style={{ minWidth: '200px' }}>Contact</th>
                  <th style={{ minWidth: '160px' }}>Address</th>
                  <th style={{ minWidth: '170px' }}>Net Earned (After 13%)</th>
                  <th style={{ minWidth: '120px' }}>Orders / Subs</th>
                  <th style={{ minWidth: '100px' }}>Status</th>
                  <th style={{ minWidth: '90px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedVendors.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No vendor partners found.
                    </td>
                  </tr>
                ) : (
                  paginatedVendors.map(vendor => (
                    <tr key={vendor.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedVendor(vendor)}>
                      <td>
                        {vendor.profile_image ? (
                          <img
                            src={vendor.profile_image}
                            alt={vendor.name}
                            style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary-light)' }}
                          />
                        ) : (
                          <div className="card-avatar" style={{ width: '42px', height: '42px', fontSize: '1.1rem' }}>
                            {vendor.name ? vendor.name[0].toUpperCase() : 'V'}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <span style={{ fontWeight: '800', color: 'var(--primary-color)', fontSize: '1rem', background: 'var(--primary-light)', padding: '3px 8px', borderRadius: '6px', width: 'fit-content' }}>
                            🍳 {vendor.kitchen_name || 'Kitchen Partner'}
                          </span>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-main)', fontWeight: '700', marginLeft: '4px' }}>
                            Owner: {vendor.name}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem' }}>
                          <div style={{ fontWeight: '600' }}>{vendor.email}</div>
                          <div style={{ color: 'var(--text-muted)' }}>📞 {vendor.phone || 'N/A'}</div>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.85rem' }}>
                        {vendor.city ? `${vendor.city}, ${vendor.state || ''}` : 'Address not listed'}
                      </td>
                      <td>
                        {(() => {
                          const { gross, commission, netEarned } = computeCommissionBreakdown(vendor.total_earnings || 0);
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                              <span style={{
                                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                color: '#ffffff',
                                padding: '5px 12px',
                                borderRadius: '20px',
                                fontWeight: '800',
                                fontSize: '0.88rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                width: 'fit-content',
                                boxShadow: '0 2px 5px rgba(16, 185, 129, 0.22)'
                              }}>
                                Net: ₹{Math.round(netEarned).toLocaleString('en-IN')}
                              </span>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                                Gross ₹{Math.round(gross).toLocaleString('en-IN')} • -₹{Math.round(commission).toLocaleString('en-IN')} (13%)
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                      <td style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                        {vendor.total_orders || 0} / {vendor.active_subscriptions_count || 0}
                      </td>
                      <td>
                        <StatusBadge status={vendor.is_active ? 'active' : 'inactive'} />
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <button
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', color: 'var(--primary-color)', borderColor: 'var(--primary-color)' }}
                          onClick={() => setSelectedVendor(vendor)}
                        >
                          Profile
                        </button>
                      </td>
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
            totalItems={filteredVendors.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      ) : (
        <div>
          {paginatedVendors.length === 0 ? (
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
                <Store size={28} color="#ea580c" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)', fontWeight: '800' }}>
                No Kitchen Partners in {cityScope || 'this view'}
              </h3>
              <p style={{ margin: '8px auto 0', color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '460px', lineHeight: '1.5' }}>
                {cityScope
                  ? `No kitchen partners have been registered or active in ${cityScope} yet. As local kitchens are added, they will appear here automatically.`
                  : 'No vendor partners found matching the active search or filters.'}
              </p>
            </div>
          ) : (
            <div className="card-grid">
              {paginatedVendors.map(vendor => (
                <div
                  key={vendor.id}
                  className="vendor-card"
                  onClick={() => setSelectedVendor(vendor)}
                  style={{ borderTop: '4px solid var(--primary-color)' }}
                >
                  <div className="card-header-main">
                    {vendor.profile_image ? (
                      <img
                        src={vendor.profile_image}
                        alt={vendor.name}
                        style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary-light)' }}
                      />
                    ) : (
                      <div className="card-avatar" style={{ width: '56px', height: '56px', fontSize: '1.4rem' }}>
                        {vendor.name ? vendor.name[0].toUpperCase() : 'V'}
                      </div>
                    )}
                    <div className="card-title-info">
                      <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--primary-color)', background: 'var(--primary-light)', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginBottom: '4px' }}>
                        Kitchen Partner
                      </span>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-main)' }}>
                        {vendor.kitchen_name || 'Kitchen Partner'}
                      </h3>
                      <p style={{ fontWeight: '600', color: 'var(--text-muted)' }}>👤 {vendor.name}</p>
                    </div>
                  </div>

                  <div className="card-details">
                    <div className="detail-row">
                      <Mail size={16} />
                      <span>{vendor.email}</span>
                    </div>
                    <div className="detail-row">
                      <Phone size={16} />
                      <span>{vendor.phone || 'N/A'}</span>
                    </div>
                    <div className="detail-row">
                      <MapPin size={16} />
                      <span>{vendor.address || 'Address not listed'}</span>
                    </div>
                  </div>

                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {(() => {
                      const { gross, commission, netEarned } = computeCommissionBreakdown(vendor.total_earnings || 0);
                      return (
                        <div style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#ffffff', padding: '8px 12px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)' }}>
                          <span style={{ fontSize: '0.65rem', opacity: 0.9, fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Net Earned (87%)</span>
                          <span style={{ fontSize: '1.08rem', fontWeight: '900' }}>₹{Math.round(netEarned).toLocaleString('en-IN')}</span>
                          <span style={{ fontSize: '0.65rem', opacity: 0.9, display: 'block' }}>
                            Gross ₹{Math.round(gross).toLocaleString('en-IN')} • -₹{Math.round(commission).toLocaleString('en-IN')} (13%)
                          </span>
                        </div>
                      );
                    })()}
                    <div style={{ background: '#f1f5f9', padding: '8px 12px', borderRadius: '8px' }}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Orders / Subs</span>
                      <span style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--text-main)' }}>{vendor.total_orders || 0} / {vendor.active_subscriptions_count || 0}</span>
                    </div>
                  </div>

                  <div className="card-actions" onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status</span>
                      <StatusBadge status={vendor.is_active ? 'active' : 'inactive'} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Verification</span>
                      <StatusBadge status={vendor.is_verified ? 'true' : 'false'} text={vendor.is_verified ? 'Verified' : 'Pending'} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredVendors.length > pageSize && (
            <div style={{ marginTop: '20px' }}>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredVendors.length}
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
