import React from 'react';
import { X, Mail, Phone, MapPin } from 'lucide-react';
import { computeCommissionBreakdown } from '../../utils/analyticsUtils';

export default function VendorDetailModal({
  selectedVendor,
  setSelectedVendor,
  handleToggleVendorStatus,
  handleToggleVendorVerification,
  vendorDocuments = [],
  handleToggleDocumentVerification
}) {
  if (!selectedVendor) return null;

  return (
    <div className="modal-overlay" onClick={() => setSelectedVendor(null)}>
      <div className="modal-content" style={{ maxWidth: '650px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <h3>Kitchen / Vendor Complete Administrative Profile</h3>
          </div>
          <button className="modal-close" onClick={() => setSelectedVendor(null)}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="modal-details-grid">
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '10px' }}>
              {selectedVendor.profile_image ? (
                <img
                  src={selectedVendor.profile_image}
                  alt={selectedVendor.name}
                  style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div className="card-avatar" style={{ width: '64px', height: '64px', fontSize: '1.5rem' }}>
                  {selectedVendor.name ? selectedVendor.name[0].toUpperCase() : 'V'}
                </div>
              )}
              <div>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '700' }}>{selectedVendor.name}</h2>
                <p style={{ color: 'var(--text-muted)' }}>Vendor ID: #{selectedVendor.id}</p>
              </div>
            </div>

            <div>
              <h4 className="detail-section-title">Earning & 13% Commission Summary</h4>
              {(() => {
                const { gross, commission, netEarned } = computeCommissionBreakdown(selectedVendor.total_earnings || 0);
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '12px', padding: '12px 0' }}>
                    <div style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff', padding: '14px', borderRadius: '10px', boxShadow: 'var(--shadow-sm)' }}>
                      <span style={{ fontSize: '0.72rem', opacity: 0.9, fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Net Earned (87%)</span>
                      <h3 style={{ fontSize: '1.35rem', fontWeight: '800', marginTop: '4px' }}>₹{Math.round(netEarned).toLocaleString('en-IN')}</h3>
                    </div>
                    <div style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', padding: '14px', borderRadius: '10px' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Portal Fee (13%)</span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '800', marginTop: '4px' }}>-₹{Math.round(commission).toLocaleString('en-IN')}</h3>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Gross Earnings</span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '800', marginTop: '4px', color: 'var(--text-main)' }}>₹{Math.round(gross).toLocaleString('en-IN')}</h3>
                    </div>
                    <div style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', color: '#fff', padding: '14px', borderRadius: '10px', boxShadow: 'var(--shadow-sm)' }}>
                      <span style={{ fontSize: '0.72rem', opacity: 0.9, fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Wallet Balance</span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '800', marginTop: '4px' }}>₹{selectedVendor.wallet_balance?.toLocaleString('en-IN') || 0}</h3>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Total Orders</span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '700', marginTop: '4px', color: 'var(--text-main)' }}>{selectedVendor.total_orders || 0}</h3>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Active Subs</span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '700', marginTop: '4px', color: 'var(--text-main)' }}>{selectedVendor.active_subscriptions_count || 0}</h3>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div>
              <h4 className="detail-section-title">Contact Channels</h4>
              <div style={{ padding: '12px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="detail-row">
                  <Mail size={16} />
                  <span style={{ fontWeight: '600' }}>Email:</span>
                  <span>{selectedVendor.email}</span>
                </div>
                <div className="detail-row">
                  <Phone size={16} />
                  <span style={{ fontWeight: '600' }}>Phone:</span>
                  <span>{selectedVendor.phone || 'Not listed'}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="detail-section-title">Operation Details</h4>
              <div style={{ padding: '12px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="detail-row">
                  <MapPin size={16} />
                  <span style={{ fontWeight: '600' }}>Full Address:</span>
                  <span>{selectedVendor.address || 'Not listed'}</span>
                </div>
                {selectedVendor.building_name && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>Building:</span>
                    <span>{selectedVendor.building_name}</span>
                  </div>
                )}
                {selectedVendor.street && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>Street:</span>
                    <span>{selectedVendor.street}</span>
                  </div>
                )}
                {selectedVendor.landmark && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>Landmark:</span>
                    <span>{selectedVendor.landmark}</span>
                  </div>
                )}
                {selectedVendor.area && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>Area:</span>
                    <span>{selectedVendor.area}</span>
                  </div>
                )}
                {selectedVendor.taluka && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>Taluka:</span>
                    <span>{selectedVendor.taluka}</span>
                  </div>
                )}
                {selectedVendor.district && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>District (Dist):</span>
                    <span>{selectedVendor.district}</span>
                  </div>
                )}
                {selectedVendor.city && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>City:</span>
                    <span>{selectedVendor.city}</span>
                  </div>
                )}
                {selectedVendor.state && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>State:</span>
                    <span>{selectedVendor.state}</span>
                  </div>
                )}
                {selectedVendor.pincode && (
                  <div className="detail-row">
                    <span style={{ width: '16px' }}></span>
                    <span style={{ fontWeight: '600' }}>Pincode:</span>
                    <span>{selectedVendor.pincode}</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h4 className="detail-section-title">Submitted Verification Documents</h4>
              <div style={{ padding: '10px 0' }}>
                {(() => {
                  const docs = (vendorDocuments || []).filter(d => d.vendor_id === selectedVendor.id);
                  if (docs.length === 0) {
                    return <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No verification documents on record for this vendor.</p>;
                  }
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {docs.map(doc => (
                        <div
                          key={doc.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: '#f8fafc',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            padding: '10px 14px'
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                              📄 {doc.document_type}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              No: <span style={{ fontFamily: 'monospace', fontWeight: '700' }}>{doc.document_number}</span> • Name: {doc.full_name} {doc.dob ? `• DOB: ${doc.dob}` : ''}
                            </div>
                          </div>
                          <button
                            style={{
                              backgroundColor: doc.is_verified ? '#dcfce7' : '#fef3c7',
                              color: doc.is_verified ? '#166534' : '#92400e',
                              border: doc.is_verified ? '1px solid #bbf7d0' : '1px solid #fde68a',
                              padding: '5px 10px',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                            onClick={() => handleToggleDocumentVerification(doc.id, doc.is_verified)}
                          >
                            {doc.is_verified ? '✓ Verified' : '⏳ Verify Pending'}
                          </button>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div>
              <h4 className="detail-section-title">Administrative Actions</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px' }}>
                <div className="toggle-switch-wrapper">
                  <span className="switch-label">Live App Status (Is Active)</span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={selectedVendor.is_active || false}
                      onChange={() => handleToggleVendorStatus(selectedVendor.id, selectedVendor.is_active)}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="toggle-switch-wrapper">
                  <span className="switch-label">Verified Partner Badge (Is Verified)</span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={selectedVendor.is_verified || false}
                      onChange={() => handleToggleVendorVerification(selectedVendor.id, selectedVendor.is_verified)}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </div>

          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setSelectedVendor(null)}>Close</button>
        </div>
      </div>
    </div>
  );
}
