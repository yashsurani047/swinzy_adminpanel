import React, { useState, useMemo } from 'react';
import {
  RefreshCw,
  Trash2,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Search,
  UserX,
  Phone,
  Mail,
  Calendar,
  Building2,
  Clock,
  ShieldAlert
} from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function AccountDeletionRequestsView({
  requests = [],
  citiesList = [],
  searchQuery = '',
  onRefresh,
  handleAccountDeletionAction,
  cityScope = null,
  isRefreshing = false
}) {
  const [selectedCity, setSelectedCity] = useState(cityScope || 'All');
  const [selectedStatus, setSelectedStatus] = useState('pending');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [approveModal, setApproveModal] = useState({ open: false, request: null });
  const [rejectModal, setRejectModal] = useState({ open: false, request: null });
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableCities = useMemo(() => {
    const fromRequests = requests.map(r => r.city).filter(Boolean);
    return Array.from(new Set(['All', ...citiesList, ...fromRequests]));
  }, [citiesList, requests]);

  // Counts
  const counts = useMemo(() => {
    const scoped = cityScope
      ? requests.filter(r => (r.city || '').toLowerCase() === cityScope.toLowerCase())
      : requests;
    return {
      pending: scoped.filter(r => r.status === 'pending').length,
      approved: scoped.filter(r => r.status === 'approved').length,
      rejected: scoped.filter(r => r.status === 'rejected').length,
      all: scoped.length
    };
  }, [requests, cityScope]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return requests
      .filter(req => {
        // Status filter
        if (selectedStatus !== 'all' && req.status !== selectedStatus) return false;

        // City filter
        if (cityScope) {
          if ((req.city || '').toLowerCase() !== cityScope.toLowerCase()) return false;
        } else if (selectedCity !== 'All') {
          if ((req.city || '').toLowerCase() !== selectedCity.toLowerCase()) return false;
        }

        // Search query
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const name = (req.user_name || '').toLowerCase();
          const phone = (req.user_phone || '').toLowerCase();
          const email = (req.user_email || '').toLowerCase();
          const reason = (req.reason || '').toLowerCase();
          return name.includes(q) || phone.includes(q) || email.includes(q) || reason.includes(q);
        }

        return true;
      });
  }, [requests, selectedStatus, selectedCity, cityScope, searchQuery]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedStatus, selectedCity, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredRequests.length / pageSize) || 1;
  const paginatedRequests = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRequests.slice(start, start + pageSize);
  }, [filteredRequests, currentPage, pageSize]);

  const openApprove = (req) => {
    setApproveModal({ open: true, request: req });
  };

  const closeApprove = () => {
    setApproveModal({ open: false, request: null });
  };

  const confirmApprove = async () => {
    if (!approveModal.request) return;
    setIsSubmitting(true);
    await handleAccountDeletionAction(approveModal.request.id, 'approve');
    setIsSubmitting(false);
    closeApprove();
  };

  const openReject = (req) => {
    setRejectModal({ open: true, request: req });
    setRejectReason('');
    setRejectError('');
  };

  const closeReject = () => {
    setRejectModal({ open: false, request: null });
    setRejectReason('');
    setRejectError('');
  };

  const submitReject = async () => {
    if (!rejectReason.trim()) {
      setRejectError('Please enter a rejection reason.');
      return;
    }
    setIsSubmitting(true);
    await handleAccountDeletionAction(rejectModal.request.id, 'reject', rejectReason.trim());
    setIsSubmitting(false);
    closeReject();
  };

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <div className="page-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2>{cityScope ? (cityScope + ' Account Deletion Requests') : 'Account Deletion Requests'}</h2>
            {counts.pending > 0 && (
              <span style={{
                background: '#fef3c7',
                color: '#b45309',
                padding: '4px 10px',
                borderRadius: '12px',
                fontSize: '0.8rem',
                fontWeight: '800',
                border: '1px solid #fde68a'
              }}>
                {counts.pending} Under Process
              </span>
            )}
          </div>
          <p>
            {cityScope
              ? ("Manage customer account deletion requests in " + cityScope + ". City Admin approval is required to finalize deletion.")
              : 'Review customer deletion requests across all cities. Approved accounts are deactivated in compliance with data privacy policies.'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
            >
              <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Status Tabs & City Filter Bar ── */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        marginBottom: '20px',
        padding: '14px 16px',
        background: '#fff',
        borderRadius: '14px',
        border: '1px solid var(--border-color)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        {/* Status Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {[
            { id: 'pending', label: 'Under Process', count: counts.pending, color: '#f59e0b' },
            { id: 'approved', label: 'Approved', count: counts.approved, color: '#10b981' },
            { id: 'rejected', label: 'Rejected', count: counts.rejected, color: '#ef4444' },
            { id: 'all', label: 'All Requests', count: counts.all, color: '#64748b' }
          ].map(tab => {
            const isActive = selectedStatus === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedStatus(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '10px',
                  border: isActive ? '1.5px solid var(--primary-color)' : '1px solid transparent',
                  background: isActive ? 'rgba(234, 88, 12, 0.08)' : '#f8fafc',
                  color: isActive ? 'var(--primary-color)' : '#64748b',
                  fontSize: '0.85rem',
                  fontWeight: isActive ? '800' : '600',
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  padding: '2px 7px',
                  borderRadius: '10px',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  background: isActive ? 'var(--primary-color)' : '#e2e8f0',
                  color: isActive ? '#fff' : '#475569'
                }}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* City Filter (if not locked to cityScope) */}
        {!cityScope && availableCities.length > 2 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={16} color="#64748b" />
            <select
              value={selectedCity}
              onChange={e => setSelectedCity(e.target.value)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                fontWeight: '600',
                color: '#334155',
                outline: 'none',
                background: '#fff'
              }}
            >
              {availableCities.map(c => (
                <option key={c} value={c}>{c === 'All' ? 'All Cities' : c}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ── Requests List ── */}
      {filteredRequests.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: '#fff',
          borderRadius: '16px',
          border: '1px dashed #cbd5e1',
          margin: '20px 0'
        }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '50%',
            background: '#f1f5f9', display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 16px'
          }}>
            <UserX size={26} color="#94a3b8" />
          </div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e293b', fontWeight: '700' }}>
            No Deletion Requests Found
          </h3>
          <p style={{ margin: '8px 0 0', fontSize: '0.88rem', color: '#64748b' }}>
            {selectedStatus === 'pending'
              ? 'There are currently no customer accounts under process of deletion.'
              : 'No requests matched your active filters.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {paginatedRequests.map(req => {
            const isPending = req.status === 'pending';
            const isApproved = req.status === 'approved';
            const isRejected = req.status === 'rejected';

            return (
              <div
                key={req.id}
                style={{
                  background: '#fff',
                  borderRadius: '16px',
                  border: isPending ? '1.5px solid #fde68a' : '1px solid var(--border-color)',
                  padding: '20px',
                  boxShadow: isPending ? '0 4px 14px rgba(245, 158, 11, 0.08)' : '0 2px 6px rgba(0,0,0,0.02)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                {/* Top Row: User identity & Status Badge */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    {req.user_profile_image ? (
                      <img
                        src={req.user_profile_image}
                        alt={req.user_name}
                        style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div style={{
                        width: '48px', height: '48px', borderRadius: '50%',
                        background: 'linear-gradient(135deg, #f97316, #ea580c)',
                        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.1rem', fontWeight: '800'
                      }}>
                        {req.user_name ? req.user_name[0].toUpperCase() : 'U'}
                      </div>
                    )}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#0f172a' }}>
                          {req.user_name || 'Valued User'}
                        </h3>
                        <span style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: '#f1f5f9',
                          color: '#475569',
                          fontWeight: '700'
                        }}>
                          ID #{req.user_id}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '4px', fontSize: '0.82rem', color: '#64748b' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={13} /> {req.user_phone || 'No phone'}
                        </span>
                        {req.user_email && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Mail size={13} /> {req.user_email}
                          </span>
                        )}
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Building2 size={13} /> {req.city || 'General'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {isPending && (
                      <span style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        background: '#fef3c7', color: '#b45309',
                        border: '1px solid #fde68a', padding: '6px 12px',
                        borderRadius: '20px', fontSize: '0.82rem', fontWeight: '800'
                      }}>
                        <Clock size={14} /> Under Process of Deletion
                      </span>
                    )}
                    {isApproved && (
                      <span style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        background: '#ecfdf5', color: '#065f46',
                        border: '1px solid #a7f3d0', padding: '6px 12px',
                        borderRadius: '20px', fontSize: '0.82rem', fontWeight: '800'
                      }}>
                        <CheckCircle2 size={14} /> Approved & Deactivated
                      </span>
                    )}
                    {isRejected && (
                      <span style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        background: '#fef2f2', color: '#991b1b',
                        border: '1px solid #fecaca', padding: '6px 12px',
                        borderRadius: '20px', fontSize: '0.82rem', fontWeight: '800'
                      }}>
                        <AlertTriangle size={14} /> Request Rejected
                      </span>
                    )}
                  </div>
                </div>

                {/* Reason & Context Quote Box */}
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  fontSize: '0.85rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: '700', color: '#475569' }}>User Reason for Deletion:</span>
                    <span style={{ color: '#94a3b8', fontSize: '0.78rem' }}>
                      Requested: {req.created_at ? new Date(req.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                    </span>
                  </div>
                  <p style={{ margin: 0, color: '#1e293b', fontStyle: 'italic', lineHeight: '1.45' }}>
                    &ldquo;{req.reason || 'No specific reason provided.'}&rdquo;
                  </p>
                  {req.admin_notes && (
                    <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #cbd5e1', fontSize: '0.82rem', color: '#64748b' }}>
                      <strong>City Admin Notes:</strong> {req.admin_notes}
                    </div>
                  )}
                </div>

                {/* Account Metrics & Action Buttons */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  borderTop: '1px solid #f1f5f9',
                  paddingTop: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.82rem', color: '#64748b' }}>
                    <div>
                      Total Orders: <strong style={{ color: '#1e293b' }}>{req.orders_count || 0}</strong>
                    </div>
                    <div>
                      Lifetime Spend: <strong style={{ color: '#16a34a' }}>₹{req.total_spent || 0}</strong>
                    </div>
                  </div>

                  {isPending && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <button
                        onClick={() => openReject(req)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          background: '#fff',
                          color: '#475569',
                          fontWeight: '700',
                          fontSize: '0.85rem',
                          cursor: 'pointer'
                        }}
                      >
                        <RotateCcw size={14} /> Reject
                      </button>

                      <button
                        onClick={() => openApprove(req)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: 'none',
                          background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                          color: '#fff',
                          fontWeight: '800',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(239, 68, 68, 0.25)'
                        }}
                      >
                        <CheckCircle2 size={14} /> Approve Deletion
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {filteredRequests.length > pageSize && (
            <div style={{ marginTop: '20px' }}>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredRequests.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </div>
      )}

      {/* ── Approve Modal ── */}
      {approveModal.open && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          backgroundColor: 'rgba(15,23,42,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(3px)',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '18px',
            padding: '28px',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '50%',
                background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <UserX size={22} color="#dc2626" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>
                  Approve Account Deletion
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                  {approveModal.request?.user_name} ({approveModal.request?.user_phone})
                </p>
              </div>
            </div>

            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '20px',
              fontSize: '0.85rem',
              color: '#991b1b',
              lineHeight: '1.5'
            }}>
              <strong>Warning:</strong> Approving this request will immediately deactivate this user account and complete their account deletion workflow.
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={closeApprove}
                disabled={isSubmitting}
                style={{
                  flex: 1, padding: '10px', borderRadius: '10px',
                  border: '1px solid #cbd5e1', background: '#f8fafc',
                  color: '#475569', fontWeight: '700', fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmApprove}
                disabled={isSubmitting}
                style={{
                  flex: 1, padding: '10px', borderRadius: '10px',
                  border: 'none', background: '#dc2626',
                  color: '#fff', fontWeight: '800', fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                {isSubmitting ? 'Approving...' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Modal ── */}
      {rejectModal.open && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          backgroundColor: 'rgba(15,23,42,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(3px)',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '18px',
            padding: '28px',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '50%',
                background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <RotateCcw size={22} color="#d97706" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>
                  Reject Deletion Request
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                  {rejectModal.request?.user_name}
                </p>
              </div>
            </div>

            <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: '700', color: '#334155' }}>
              Rejection Reason <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <textarea
              autoFocus
              rows={3}
              placeholder="e.g. Account has active subscription or pending delivery. Please cancel active orders first."
              value={rejectReason}
              onChange={e => { setRejectReason(e.target.value); setRejectError(''); }}
              style={{
                width: '100%',
                borderRadius: '10px',
                border: rejectError ? '2px solid #ef4444' : '1.5px solid #e2e8f0',
                padding: '10px 12px',
                fontSize: '0.85rem',
                outline: 'none',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            />
            {rejectError && (
              <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#ef4444', fontWeight: '600' }}>
                {rejectError}
              </p>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                onClick={closeReject}
                disabled={isSubmitting}
                style={{
                  flex: 1, padding: '10px', borderRadius: '10px',
                  border: '1px solid #cbd5e1', background: '#f8fafc',
                  color: '#475569', fontWeight: '700', fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={submitReject}
                disabled={isSubmitting}
                style={{
                  flex: 1, padding: '10px', borderRadius: '10px',
                  border: 'none', background: '#d97706',
                  color: '#fff', fontWeight: '800', fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                {isSubmitting ? 'Submitting...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
