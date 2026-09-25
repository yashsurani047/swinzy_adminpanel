import React, { useState, useMemo } from 'react';
import { RefreshCw, Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function ItemDeletionRequestsView({
  items = [],
  vendors = [],
  citiesList = [],
  searchQuery = '',
  onRefresh,
  handleItemDeletionAction
}) {
  const [selectedCity, setSelectedCity] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const availableCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [vendors]);
  }, [citiesList, vendors]);

  const vendorCityMap = useMemo(() => {
    const map = new Map();
    vendors.forEach(v => {
      if (v.id) map.set(v.id.toString(), v.city || '');
      if (v.kitchen_name) map.set(v.kitchen_name.toLowerCase(), v.city || '');
      if (v.restaurant_name) map.set(v.restaurant_name.toLowerCase(), v.city || '');
    });
    return map;
  }, [vendors]);

  // Filter items where deletion was requested
  const deletionRequests = useMemo(() => {
    return items.filter(item => item.deletion_requested === true);
  }, [items]);

  const filteredItems = useMemo(() => {
    return deletionRequests
      .filter(item => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        const name = (item.item_name || item.name || '').toLowerCase();
        const kitchen = (item.restaurant_name || '').toLowerCase();
        return name.includes(q) || kitchen.includes(q);
      })
      .filter(item => {
        const itemCity = item.city ||
          vendorCityMap.get((item.vendor_id || item.restaurant_id || '').toString()) ||
          vendorCityMap.get((item.restaurant_name || '').toLowerCase()) ||
          '';

        return selectedCity === 'All' ||
          (itemCity && itemCity.toLowerCase() === selectedCity.toLowerCase()) ||
          (item.restaurant_address && item.restaurant_address.toLowerCase().includes(selectedCity.toLowerCase()));
      });
  }, [deletionRequests, searchQuery, selectedCity, vendorCityMap]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedCity, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredItems.length / pageSize) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  // ── Reject modal state ──────────────────────────────────────────────────
  const [rejectModal, setRejectModal] = useState({ open: false, itemId: null, itemName: '' });
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const openRejectModal = (item) => {
    setRejectModal({ open: true, itemId: item.id, itemName: item.item_name || item.name || 'Item' });
    setRejectReason('');
    setRejectError('');
  };

  const closeRejectModal = () => {
    setRejectModal({ open: false, itemId: null, itemName: '' });
    setRejectReason('');
    setRejectError('');
  };

  const submitReject = () => {
    if (!rejectReason.trim()) {
      setRejectError('Rejection reason is mandatory. Please enter a reason before submitting.');
      return;
    }
    handleItemDeletionAction(rejectModal.itemId, 'reject', rejectReason.trim());
    closeRejectModal();
  };
  // ────────────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* ── Reject Reason Modal ─────────────────────────────────────────── */}
      {rejectModal.open && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          backgroundColor: 'rgba(15,23,42,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(3px)',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '32px 28px',
            width: '100%',
            maxWidth: '480px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{
                width: '42px', height: '42px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0
              }}>
                <RotateCcw size={20} color="#fff" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#0f172a' }}>
                  Reject Deletion Request
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>
                  {rejectModal.itemName}
                </p>
              </div>
            </div>

            {/* Info banner */}
            <div style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '20px',
              display: 'flex',
              gap: '10px',
              alignItems: 'flex-start'
            }}>
              <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: '1px' }} />
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#92400e', lineHeight: '1.5' }}>
                The rejection reason will be <strong>visible to the kitchen partner</strong> in their app so they understand why the deletion was declined.
              </p>
            </div>

            {/* Reason textarea */}
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: '700', color: '#334155' }}>
              Rejection Reason <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <textarea
              autoFocus
              rows={4}
              placeholder="e.g. This item is still on the active menu and has pending orders. Please re-submit after fulfilling all orders."
              value={rejectReason}
              onChange={e => { setRejectReason(e.target.value); setRejectError(''); }}
              style={{
                width: '100%',
                borderRadius: '10px',
                border: rejectError ? '2px solid #ef4444' : '1.5px solid #e2e8f0',
                padding: '12px 14px',
                fontSize: '0.88rem',
                color: '#1e293b',
                resize: 'vertical',
                outline: 'none',
                fontFamily: 'inherit',
                lineHeight: '1.6',
                boxSizing: 'border-box',
              }}
            />
            {/* Character count / error */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
              {rejectError
                ? <span style={{ fontSize: '0.78rem', color: '#ef4444', fontWeight: '600' }}>{rejectError}</span>
                : <span />
              }
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: 'auto' }}>
                {rejectReason.length} characters
              </span>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              <button
                onClick={closeRejectModal}
                style={{
                  flex: 1, padding: '11px', borderRadius: '10px',
                  border: '1.5px solid #e2e8f0', background: '#f8fafc',
                  color: '#475569', fontWeight: '700', fontSize: '0.9rem',
                  cursor: 'pointer', fontFamily: 'inherit'
                }}
              >
                Cancel
              </button>
              <button
                onClick={submitReject}
                style={{
                  flex: 1, padding: '11px', borderRadius: '10px',
                  border: 'none',
                  background: rejectReason.trim()
                    ? 'linear-gradient(135deg, #f59e0b, #d97706)'
                    : '#e2e8f0',
                  color: rejectReason.trim() ? '#fff' : '#94a3b8',
                  fontWeight: '800', fontSize: '0.9rem',
                  cursor: rejectReason.trim() ? 'pointer' : 'not-allowed',
                  fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
                }}
              >
                <RotateCcw size={15} /> Submit Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div className="page-title">
          <h2>Food Item Deletion Requests</h2>
          <p>Review and approve item removal requests submitted by kitchen partners.</p>
        </div>
        <button className="btn-refresh" onClick={onRefresh}>
          <RefreshCw size={16} />
          <span>Refresh Requests</span>
        </button>
      </div>

      {/* Filter Toolbar: Status Pill & City Filter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div className="filter-pills" style={{ marginBottom: 0 }}>
          <button className="filter-pill-btn active-pending">
            Pending Deletions <span className="filter-count-badge">{deletionRequests.length}</span>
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

      <div className="card-section" style={{ padding: 0 }}>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Photo</th>
                <th style={{ minWidth: '200px' }}>Food Item &amp; Kitchen</th>
                <th style={{ minWidth: '130px' }}>Meal &amp; Price</th>
                <th style={{ minWidth: '180px' }}>Date Requested</th>
                <th style={{ minWidth: '160px', textAlign: 'center' }}>Review Status</th>
                <th style={{ minWidth: '240px', textAlign: 'right' }}>Admin Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map(item => {
                const title = item.item_name || item.name || 'Unnamed Item';
                const photo = item.photos && item.photos.length > 0 ? item.photos[0] : null;
                const isConfirming = confirmDeleteId === item.id;

                return (
                  <tr key={item.id} style={{ backgroundColor: 'rgba(254, 242, 242, 0.4)' }}>
                    <td>
                      {photo ? (
                        <img
                          src={photo}
                          alt={title}
                          style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #fecaca' }}
                        />
                      ) : (
                        <div className="card-avatar" style={{ width: '48px', height: '48px', fontSize: '1.2rem', borderRadius: '8px', background: '#fee2e2' }}>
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
                          🍳 {item.restaurant_name || 'Kitchen Partner'} (Vendor ID: {item.vendor_id})
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontWeight: '800', color: 'var(--primary-color)', fontSize: '0.95rem' }}>
                          ₹{item.price}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                          {item.meal_type || 'General'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '500' }}>
                        {item.deletion_requested_at ? new Date(item.deletion_requested_at).toLocaleString('en-IN', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit', second: '2-digit'
                        }) : 'Pending 24-hr Review'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        backgroundColor: '#fee2e2',
                        color: '#dc2626',
                        border: '1px solid #fca5a5',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '0.78rem',
                        fontWeight: '700',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}>
                        <AlertTriangle size={13} /> DELETION REQUESTED
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                        {isConfirming ? (
                          <>
                            <span style={{ fontSize: '0.78rem', color: '#dc2626', fontWeight: '700' }}>Confirm delete?</span>
                            <button
                              style={{
                                backgroundColor: '#dc2626',
                                color: '#fff',
                                border: 'none',
                                padding: '6px 12px',
                                fontSize: '0.8rem',
                                fontWeight: '700',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                              onClick={() => {
                                handleItemDeletionAction(item.id, 'approve');
                                setConfirmDeleteId(null);
                              }}
                            >
                              Yes, Delete
                            </button>
                            <button
                              style={{
                                backgroundColor: '#94a3b8',
                                color: '#fff',
                                border: 'none',
                                padding: '6px 10px',
                                fontSize: '0.8rem',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              style={{
                                backgroundColor: '#ef4444',
                                color: '#fff',
                                border: 'none',
                                padding: '7px 12px',
                                fontSize: '0.82rem',
                                fontWeight: '600',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                boxShadow: '0 2px 4px rgba(239, 68, 68, 0.2)'
                              }}
                              onClick={() => setConfirmDeleteId(item.id)}
                            >
                              <Trash2 size={14} /> Approve Deletion
                            </button>
                            <button
                              style={{
                                backgroundColor: '#fffbeb',
                                color: '#92400e',
                                border: '1.5px solid #fde68a',
                                padding: '7px 12px',
                                fontSize: '0.82rem',
                                fontWeight: '600',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                              onClick={() => openRejectModal(item)}
                            >
                              <RotateCcw size={14} /> Reject / Restore
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🎉</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>No Pending Deletion Requests</div>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>All food item listings are active and verified.</div>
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
    </div>
  );
}
