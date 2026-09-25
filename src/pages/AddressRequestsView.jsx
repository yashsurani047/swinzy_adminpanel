import React, { useState, useMemo } from 'react';
import { RefreshCw, Check, X } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function AddressRequestsView({
  addressRequests = [],
  vendors = [],
  citiesList = [],
  pendingAddressCount = 0,
  searchQuery = '',
  onRefresh,
  handleAddressRequestAction
}) {
  const [addressFilter, setAddressFilter] = useState('all');
  const [selectedCity, setSelectedCity] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const availableCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [addressRequests, vendors]);
  }, [citiesList, addressRequests, vendors]);

  const vendorCityMap = useMemo(() => {
    const map = new Map();
    vendors.forEach(v => {
      if (v.id) map.set(v.id.toString(), v.city || '');
      if (v.kitchen_name) map.set(v.kitchen_name.toLowerCase(), v.city || '');
      if (v.restaurant_name) map.set(v.restaurant_name.toLowerCase(), v.city || '');
    });
    return map;
  }, [vendors]);

  // Filtered dataset based on filter pill, city & global search
  const filteredRequests = useMemo(() => {
    return addressRequests
      .filter(r => {
        if (addressFilter === 'pending') return r.status === 'pending';
        if (addressFilter === 'approved') return r.status === 'approved' || r.status === 'completed';
        if (addressFilter === 'rejected') return r.status === 'rejected';
        return true;
      })
      .filter(r => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
          (r.restaurant_name && r.restaurant_name.toLowerCase().includes(q)) ||
          (r.vendor_name && r.vendor_name.toLowerCase().includes(q)) ||
          (r.reason && r.reason.toLowerCase().includes(q)) ||
          (r.phone && r.phone.includes(q))
        );
      })
      .filter(r => {
        const reqCity = r.city ||
          vendorCityMap.get((r.vendor_id || '').toString()) ||
          vendorCityMap.get((r.restaurant_name || '').toLowerCase()) ||
          '';

        return selectedCity === 'All' ||
          (reqCity && reqCity.toLowerCase() === selectedCity.toLowerCase()) ||
          (r.new_address && r.new_address.toLowerCase().includes(selectedCity.toLowerCase())) ||
          (r.current_address && r.current_address.toLowerCase().includes(selectedCity.toLowerCase()));
      });
  }, [addressRequests, addressFilter, searchQuery, selectedCity, vendorCityMap]);

  // Reset page number on filter/search change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [addressFilter, selectedCity, searchQuery, pageSize]);

  // Paginated records slice
  const totalPages = Math.ceil(filteredRequests.length / pageSize) || 1;
  const paginatedRequests = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRequests.slice(start, start + pageSize);
  }, [filteredRequests, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>Address Change Requests</h2>
          <p>Review and approve location update requests submitted by kitchen partners.</p>
        </div>
        <button className="btn-refresh" onClick={onRefresh}>
          <RefreshCw size={16} />
          <span>Refresh Requests</span>
        </button>
      </div>

      {/* Filter Toolbar: Status Pills & City Filter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div className="filter-pills" style={{ marginBottom: 0 }}>
          <button
            className={`filter-pill-btn ${addressFilter === 'all' ? 'active-all' : ''}`}
            onClick={() => setAddressFilter('all')}
          >
            All <span className="filter-count-badge">{addressRequests.length}</span>
          </button>
          <button
            className={`filter-pill-btn ${addressFilter === 'pending' ? 'active-pending' : ''}`}
            onClick={() => setAddressFilter('pending')}
          >
            Pending <span className="filter-count-badge">{pendingAddressCount}</span>
          </button>
          <button
            className={`filter-pill-btn ${addressFilter === 'approved' ? 'active-approved' : ''}`}
            onClick={() => setAddressFilter('approved')}
          >
            Approved <span className="filter-count-badge">{addressRequests.filter(r => r.status === 'approved' || r.status === 'completed').length}</span>
          </button>
          <button
            className={`filter-pill-btn ${addressFilter === 'rejected' ? 'active-rejected' : ''}`}
            onClick={() => setAddressFilter('rejected')}
          >
            Rejected <span className="filter-count-badge">{addressRequests.filter(r => r.status === 'rejected').length}</span>
          </button>
        </div>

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
      </div>

      {/* Requests Table Card */}
      <div className="card-section" style={{ padding: 0 }}>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '90px', textAlign: 'center' }}>Request ID</th>
                <th style={{ minWidth: '200px' }}>Kitchen / Partner</th>
                <th style={{ minWidth: '140px' }}>Phone</th>
                <th style={{ minWidth: '280px' }}>Reason for Address Change</th>
                <th style={{ minWidth: '160px' }}>Date Submitted</th>
                <th style={{ minWidth: '120px', textAlign: 'center' }}>Status</th>
                <th style={{ minWidth: '180px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRequests.map(req => {
                const isPending = req.status === 'pending';
                const isApproved = req.status === 'approved' || req.status === 'completed';

                return (
                  <tr key={req.id} style={{ backgroundColor: isPending ? 'rgba(254, 243, 199, 0.25)' : undefined }}>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        background: '#f1f5f9',
                        color: '#475569',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        display: 'inline-block'
                      }}>
                        #{req.id}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '0.95rem' }}>
                        {req.restaurant_name || req.vendor_name || 'Kitchen Partner'}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <span style={{ background: '#e2e8f0', color: '#475569', padding: '1px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '600' }}>
                          Vendor ID: {req.vendor_id}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>📞</span> {req.phone || 'N/A'}
                      </div>
                    </td>
                    <td>
                      <div style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        fontSize: '0.88rem',
                        color: '#334155',
                        lineHeight: '1.4',
                        maxWidth: '320px',
                        wordBreak: 'break-word'
                      }}>
                        {req.reason || 'No reason specified'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '500' }}>
                        {req.created_at ? new Date(req.created_at).toLocaleString('en-IN', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit', second: '2-digit'
                        }) : 'N/A'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`badge ${isPending ? 'pending' : isApproved ? 'approved' : 'rejected'}`}>
                        {isPending ? 'PENDING' : isApproved ? 'APPROVED' : 'REJECTED'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {isPending ? (
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            style={{
                              backgroundColor: '#10b981',
                              color: '#fff',
                              border: 'none',
                              padding: '7px 14px',
                              fontSize: '0.82rem',
                              fontWeight: '600',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)',
                              transition: 'all 0.2s'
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
                              padding: '7px 14px',
                              fontSize: '0.82rem',
                              fontWeight: '600',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              boxShadow: '0 2px 4px rgba(239, 68, 68, 0.2)',
                              transition: 'all 0.2s'
                            }}
                            onClick={() => handleAddressRequestAction(req.id, 'reject')}
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{
                          fontSize: '0.85rem',
                          fontWeight: '600',
                          color: isApproved ? '#059669' : '#dc2626',
                          background: isApproved ? '#ecfdf5' : '#fef2f2',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          display: 'inline-block'
                        }}>
                          {isApproved ? '✓ Approved' : '✕ Rejected'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>No Address Change Requests</div>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>There are currently no location update requests matching this criteria.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Scalable Pagination Footer */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredRequests.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
}
