import React, { useState, useMemo } from 'react';
import { RefreshCw, Check, X, FileText, ShieldAlert, Eye } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import StatusBadge from '../components/ui/StatusBadge';
import DocumentDetailModal from '../components/modals/DocumentDetailModal';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function DocumentRequestsView({
  vendorDocuments = [],
  vendors = [],
  citiesList = [],
  pendingDocCount = 0,
  searchQuery = '',
  onRefresh,
  handleToggleDocumentVerification
}) {
  const [docFilter, setDocFilter] = useState('all');
  const [selectedCity, setSelectedCity] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedDocModal, setSelectedDocModal] = useState(null);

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

  // Filtered dataset based on filter pill & search query
  const filteredDocuments = useMemo(() => {
    return vendorDocuments
      .filter(doc => {
        if (docFilter === 'pending') return !doc.is_verified;
        if (docFilter === 'verified') return doc.is_verified;
        return true;
      })
      .filter(doc => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
          (doc.document_type && doc.document_type.toLowerCase().includes(q)) ||
          (doc.document_number && doc.document_number.toLowerCase().includes(q)) ||
          (doc.full_name && doc.full_name.toLowerCase().includes(q)) ||
          (doc.restaurant_name && doc.restaurant_name.toLowerCase().includes(q)) ||
          (doc.vendor_name && doc.vendor_name.toLowerCase().includes(q)) ||
          (doc.phone && doc.phone.includes(q))
        );
      })
      .filter(doc => {
        const docCity = doc.city ||
          vendorCityMap.get((doc.vendor_id || '').toString()) ||
          vendorCityMap.get((doc.restaurant_name || '').toLowerCase()) ||
          vendorCityMap.get((doc.vendor_name || '').toLowerCase()) ||
          '';

        return selectedCity === 'All' ||
          (docCity && docCity.toLowerCase() === selectedCity.toLowerCase()) ||
          (doc.address && doc.address.toLowerCase().includes(selectedCity.toLowerCase()));
      });
  }, [vendorDocuments, docFilter, searchQuery, selectedCity, vendorCityMap]);

  // Reset page number when filters or search change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [docFilter, selectedCity, searchQuery, pageSize]);

  // Paginated slice
  const totalPages = Math.ceil(filteredDocuments.length / pageSize) || 1;
  const paginatedDocuments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDocuments.slice(start, start + pageSize);
  }, [filteredDocuments, currentPage, pageSize]);

  const verifiedCount = useMemo(() => {
    return vendorDocuments.filter(d => d.is_verified).length;
  }, [vendorDocuments]);

  const getDocTypeBadgeStyle = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('aadhar')) return { bg: '#e0f2fe', color: '#0369a1', border: '#bae6fd' };
    if (t.includes('pan')) return { bg: '#fef3c7', color: '#b45309', border: '#fde68a' };
    if (t.includes('fssai')) return { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' };
    if (t.includes('gst')) return { bg: '#f3e8ff', color: '#6b21a8', border: '#e9d5ff' };
    return { bg: '#f1f5f9', color: '#475569', border: '#e2e8f0' };
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>Vendor Document Requests</h2>
          <p>Inspect identity and regulatory compliance document submissions from kitchen partners.</p>
        </div>
        <button className="btn-refresh" onClick={onRefresh}>
          <RefreshCw size={16} />
          <span>Refresh Documents</span>
        </button>
      </div>

      {/* Filter Toolbar: Status Pills & City Filter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div className="filter-pills" style={{ marginBottom: 0 }}>
          <button
            className={`filter-pill-btn ${docFilter === 'all' ? 'active-all' : ''}`}
            onClick={() => setDocFilter('all')}
          >
            All <span className="filter-count-badge">{vendorDocuments.length}</span>
          </button>
          <button
            className={`filter-pill-btn ${docFilter === 'pending' ? 'active-pending' : ''}`}
            onClick={() => setDocFilter('pending')}
          >
            Pending Verification <span className="filter-count-badge">{pendingDocCount}</span>
          </button>
          <button
            className={`filter-pill-btn ${docFilter === 'verified' ? 'active-approved' : ''}`}
            onClick={() => setDocFilter('verified')}
          >
            Verified <span className="filter-count-badge">{verifiedCount}</span>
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

      {/* Table Section */}
      <div className="card-section" style={{ padding: 0 }}>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '80px', textAlign: 'center' }}>Doc ID</th>
                <th style={{ minWidth: '220px' }}>Kitchen & Vendor Partner</th>
                <th style={{ minWidth: '160px' }}>Document Type</th>
                <th style={{ minWidth: '180px' }}>Document Number</th>
                <th style={{ minWidth: '180px' }}>Full Name on Doc</th>
                <th style={{ minWidth: '120px' }}>Date of Birth</th>
                <th style={{ minWidth: '130px', textAlign: 'center' }}>Status</th>
                <th style={{ minWidth: '230px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedDocuments.map(doc => {
                const isVerified = doc.is_verified;
                const typeStyle = getDocTypeBadgeStyle(doc.document_type);

                return (
                  <tr
                    key={doc.id}
                    style={{ backgroundColor: !isVerified ? 'rgba(254, 243, 199, 0.25)' : undefined, cursor: 'pointer' }}
                    onClick={() => setSelectedDocModal(doc)}
                  >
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
                        #{doc.id}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '0.95rem' }}>
                        🍳 {doc.restaurant_name || doc.vendor_name || `Vendor #${doc.vendor_id}`}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                        <span>👤 {doc.vendor_name || 'Partner'}</span>
                        {doc.phone && <span>• 📞 {doc.phone}</span>}
                      </div>
                    </td>
                    <td>
                      <span style={{
                        background: typeStyle.bg,
                        color: typeStyle.color,
                        border: `1px solid ${typeStyle.border}`,
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontWeight: '700',
                        fontSize: '0.82rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <FileText size={14} />
                        {doc.document_type}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        fontFamily: 'monospace',
                        fontWeight: '800',
                        fontSize: '0.95rem',
                        color: '#1e293b',
                        letterSpacing: '0.5px'
                      }}>
                        {doc.document_number}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600', color: '#334155', fontSize: '0.9rem' }}>
                        {doc.full_name}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '500' }}>
                        {doc.dob || 'N/A'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <StatusBadge status={isVerified ? 'approved' : 'pending'} text={isVerified ? '✓ VERIFIED' : 'PENDING'} />
                    </td>
                    <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                        <button
                          className="btn-secondary"
                          style={{
                            padding: '6px 12px',
                            fontSize: '0.8rem',
                            color: 'var(--primary-color)',
                            borderColor: 'var(--primary-color)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          onClick={() => setSelectedDocModal(doc)}
                        >
                          <Eye size={14} /> View
                        </button>
                        {!isVerified ? (
                          <>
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
                                boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)',
                                transition: 'all 0.2s'
                              }}
                              onClick={() => handleToggleDocumentVerification(doc.id, false)}
                            >
                              <Check size={14} /> Verify
                            </button>
                            <button
                              style={{
                                backgroundColor: '#f1f5f9',
                                color: '#64748b',
                                border: '1px solid #cbd5e1',
                                padding: '6px 10px',
                                fontSize: '0.8rem',
                                fontWeight: '600',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                transition: 'all 0.2s'
                              }}
                              onClick={() => handleToggleDocumentVerification(doc.id, true)}
                            >
                              <X size={14} /> Reject
                            </button>
                          </>
                        ) : (
                          <button
                            style={{
                              backgroundColor: '#fee2e2',
                              color: '#dc2626',
                              border: '1px solid #fca5a5',
                              padding: '6px 10px',
                              fontSize: '0.8rem',
                              fontWeight: '600',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              transition: 'all 0.2s'
                            }}
                            onClick={() => handleToggleDocumentVerification(doc.id, true)}
                          >
                            <ShieldAlert size={14} /> Revoke
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredDocuments.length === 0 && (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>No Document Requests Found</div>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>There are currently no document verification requests matching your filter.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredDocuments.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Document Detail Modal */}
      <DocumentDetailModal
        selectedDoc={selectedDocModal}
        setSelectedDoc={setSelectedDocModal}
        handleToggleDocumentVerification={handleToggleDocumentVerification}
      />
    </div>
  );
}
