import React, { useState, useEffect } from 'react';
import { 
  X, 
  ShieldCheck, 
  Mail, 
  Phone, 
  Briefcase, 
  CheckCircle2, 
  XCircle, 
  BarChart3, 
  Store, 
  ShoppingBag, 
  CheckSquare, 
  Square,
  Lock
} from 'lucide-react';
import { CITY_ADMIN_PERMISSIONS, cityAdminService } from '../../services/cityAdminService';

export default function CityAdminAnalysisModal({
  isOpen,
  request = null,
  vendors = [],
  orders = [],
  onClose,
  onApprove,
  onReject
}) {
  const [roleTitle, setRoleTitle] = useState('City Operations Director');
  const [analysisNotes, setAnalysisNotes] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (isOpen && request) {
      setRoleTitle(request.role_title || 'City Operations Director');
      setAnalysisNotes(request.analysis_notes || '');
      setSelectedPermissions(CITY_ADMIN_PERMISSIONS.map(p => p.id));
      setIsRejecting(false);
      setRejectionReason('');
    }
  }, [isOpen, request]);

  if (!isOpen || !request) return null;

  // City Market Demand Analysis Data
  const marketAnalysis = cityAdminService.analyzeCityDemand(request.city_name, vendors, orders);

  const togglePermission = (permId) => {
    setSelectedPermissions(prev =>
      prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]
    );
  };

  const handleSelectAll = () => setSelectedPermissions(CITY_ADMIN_PERMISSIONS.map(p => p.id));
  const handleDeselectAll = () => setSelectedPermissions([]);

  const handleApproveSubmit = (e) => {
    e.preventDefault();
    onApprove(request.id, {
      role_title: roleTitle,
      notes: analysisNotes,
      permissions: selectedPermissions
    });
  };

  const handleRejectSubmit = (e) => {
    e.preventDefault();
    if (!rejectionReason) {
      alert('Please provide a reason for declining this request.');
      return;
    }
    onReject(request.id, rejectionReason);
  };

  return (
    <div className="modal-backdrop animate-fade" onClick={onClose}>
      <div
        className="modal-content animate-slide-up"
        style={{ maxWidth: '780px', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: 'rgba(98, 0, 238, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary-color)'
            }}>
              <ShieldCheck size={24} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                City Admin Request Analysis & Authority Approval
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                Request ID: <strong style={{ color: 'var(--text-main)' }}>{request.request_id}</strong> • Target City: <strong style={{ color: 'var(--primary-color)' }}>📍 {request.city_name}</strong>
              </p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '16px 0 8px' }}>
          
          {/* Top Row: Candidate Profile & City Market Analysis side-by-side */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            
            {/* Candidate Details Card */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '16px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{ fontSize: '0.78rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Briefcase size={15} /> Candidate Credentials
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem' }}>
                <div><strong>Name:</strong> {request.name}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                  <Mail size={14} /> <span>{request.email}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                  <Phone size={14} /> <span>{request.phone || 'Not provided'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                  <Lock size={14} /> <span>Portal Password: <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>{request.password}</code></span>
                </div>
                <div style={{ marginTop: '6px', paddingTop: '8px', borderTop: '1px dashed var(--border-color)', fontSize: '0.82rem' }}>
                  <div style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Operations Experience:</div>
                  <div style={{ color: 'var(--text-main)', marginTop: '2px' }}>{request.experience || 'Not specified'}</div>
                </div>
                <div style={{ fontSize: '0.82rem', marginTop: '4px' }}>
                  <div style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Office & Fleet Capacity:</div>
                  <div style={{ color: 'var(--text-main)', marginTop: '2px' }}>{request.capacity || 'Not specified'}</div>
                </div>
              </div>
            </div>

            {/* City Market Demand Analyzer Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(98, 0, 238, 0.04), rgba(79, 70, 229, 0.04))',
              border: '1px solid rgba(98, 0, 238, 0.2)',
              borderRadius: '12px',
              padding: '16px'
            }}>
              <div style={{ fontSize: '0.78rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--primary-color)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BarChart3 size={15} /> City Demand Analytics ({request.city_name})
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div style={{ background: '#ffffff', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Store size={13} /> Active Kitchens
                  </div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--text-main)', marginTop: '2px' }}>
                    {marketAnalysis.activeVendorsCount}
                  </div>
                </div>

                <div style={{ background: '#ffffff', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ShoppingBag size={13} /> Total Orders
                  </div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--text-main)', marginTop: '2px' }}>
                    {marketAnalysis.totalOrdersCount}
                  </div>
                </div>
              </div>

              <div style={{ background: '#ffffff', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.82rem', marginBottom: '8px' }}>
                <div style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Market Potential Rating:</div>
                <div style={{ color: '#16a34a', fontWeight: '800', marginTop: '2px' }}>
                  ⭐ {marketAnalysis.marketPotential}
                </div>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                Statement of Responsibility: "{request.motivation || 'Ready to lead city growth'}"
              </div>
            </div>

          </div>

          {/* Form Actions / Rejection View */}
          {isRejecting ? (
            <form onSubmit={handleRejectSubmit} style={{ background: '#fff1f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '16px' }}>
              <h4 style={{ margin: '0 0 8px', color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <XCircle size={18} /> Decline City Admin Request
              </h4>
              <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: '#991b1b' }}>
                Specify why this candidate is not being approved for {request.city_name}.
              </p>
              <textarea
                rows={3}
                placeholder="Reason for declining application..."
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #fca5a5', marginBottom: '12px' }}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn-secondary" onClick={() => setIsRejecting(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-danger" style={{ background: '#dc2626', color: '#ffffff' }}>
                  Confirm Decline
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleApproveSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Designation & Super Admin Review Notes */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div className="form-group">
                  <label>Assign Official Role Title</label>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={e => setRoleTitle(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                  />
                </div>

                <div className="form-group">
                  <label>Super Admin Analysis Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Approved after market capacity verification"
                    value={analysisNotes}
                    onChange={e => setAnalysisNotes(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                  />
                </div>
              </div>

              {/* Granular Authority Matrix */}
              <div style={{
                background: 'var(--bg-card-alt, #f8fafc)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '16px 18px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700' }}>
                      Assign Authorities for 📍 {request.city_name}
                    </h4>
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Selected privileges will be unlocked for this City Admin strictly for {request.city_name}.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" onClick={handleSelectAll} style={{ padding: '3px 8px', fontSize: '0.75rem', background: '#e0f2fe', color: '#0284c7', border: '1px solid #bae6fd', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>
                      Grant All
                    </button>
                    <button type="button" onClick={handleDeselectAll} style={{ padding: '3px 8px', fontSize: '0.75rem', background: '#f1f5f9', color: '#64748b', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>
                      Revoke All
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                  {CITY_ADMIN_PERMISSIONS.map(perm => {
                    const isChecked = selectedPermissions.includes(perm.id);
                    return (
                      <div
                        key={perm.id}
                        onClick={() => togglePermission(perm.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          padding: '8px 10px',
                          background: isChecked ? 'rgba(98, 0, 238, 0.05)' : '#ffffff',
                          border: `1px solid ${isChecked ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          borderRadius: '8px',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ marginTop: '2px', color: isChecked ? 'var(--primary-color)' : 'var(--text-muted)' }}>
                          {isChecked ? <CheckSquare size={16} /> : <Square size={16} />}
                        </div>
                        <div>
                          <div style={{ fontSize: '0.82rem', fontWeight: '600', color: isChecked ? 'var(--text-main)' : 'var(--text-muted)' }}>
                            {perm.label}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: '1.2' }}>
                            {perm.description}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsRejecting(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: '1px solid #fee2e2',
                    background: '#fff1f2',
                    color: '#e11d48',
                    fontSize: '0.82rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Decline Request
                </button>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="btn-secondary" onClick={onClose}>
                    Close
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '800' }}
                  >
                    <CheckCircle2 size={18} />
                    <span>Approve & Grant City Admin Authority</span>
                  </button>
                </div>
              </div>

            </form>
          )}

        </div>
      </div>
    </div>
  );
}
