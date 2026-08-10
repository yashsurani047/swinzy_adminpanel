import React, { useState } from 'react';
import { X, Check, ShieldAlert, FileText, Calendar, User, Phone, Store, ZoomIn } from 'lucide-react';

export default function DocumentDetailModal({
  selectedDoc,
  setSelectedDoc,
  handleToggleDocumentVerification
}) {
  const [previewImage, setPreviewImage] = useState(null);

  if (!selectedDoc) return null;

  const isVerified = selectedDoc.is_verified;

  return (
    <>
      <div className="modal-overlay" onClick={() => setSelectedDoc(null)}>
        <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '580px', borderRadius: '16px' }}>
          <div className="modal-header" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="modal-title">
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={20} color="var(--primary-color)" />
                Document #{selectedDoc.id} Details
              </h3>
            </div>
            <button className="modal-close" onClick={() => setSelectedDoc(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
              <X size={20} />
            </button>
          </div>

          <div className="modal-body" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Vendor Summary Card */}
            <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', color: 'var(--primary-color)', fontSize: '1rem' }}>
                <Store size={18} />
                {selectedDoc.restaurant_name || selectedDoc.vendor_name || `Kitchen Partner #${selectedDoc.vendor_id}`}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <div><User size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Owner: <strong style={{ color: 'var(--text-main)' }}>{selectedDoc.vendor_name || 'N/A'}</strong></div>
                <div><Phone size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Contact: <strong style={{ color: 'var(--text-main)' }}>{selectedDoc.phone || 'N/A'}</strong></div>
              </div>
            </div>

            {/* Document Particulars */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Document Type</span>
                <span style={{ fontWeight: '800', fontSize: '1rem', color: 'var(--primary-color)' }}>{selectedDoc.document_type}</span>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Document Number</span>
                <span style={{ fontFamily: 'monospace', fontWeight: '800', fontSize: '1.05rem', color: '#1e293b' }}>{selectedDoc.document_number}</span>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Full Name on Document</span>
                <span style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--text-main)' }}>{selectedDoc.full_name || 'N/A'}</span>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Date of Birth</span>
                <span style={{ fontWeight: '600', fontSize: '0.95rem', color: 'var(--text-main)' }}>
                  <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  {selectedDoc.dob || 'N/A'}
                </span>
              </div>
            </div>

            {/* Verification Status Banner */}
            <div style={{
              padding: '12px 16px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: isVerified ? '#f0fdf4' : '#fef3c7',
              border: isVerified ? '1px solid #bbf7d0' : '1px solid #fde68a'
            }}>
              <span style={{ fontWeight: '700', fontSize: '0.9rem', color: isVerified ? '#166534' : '#92400e' }}>
                Verification Status: {isVerified ? '✓ VERIFIED' : '⏳ PENDING REVIEW'}
              </span>
            </div>

            {/* Document Photos Section */}
            <div>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-main)', marginBottom: '10px' }}>Document Photo Attachments</h4>
              {selectedDoc.photos && selectedDoc.photos.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {selectedDoc.photos.map((p, idx) => (
                    <div
                      key={p.id || idx}
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        background: '#f8fafc',
                        cursor: 'pointer',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                      }}
                      onClick={() => setPreviewImage({ url: p.url, title: `${selectedDoc.document_type} - ${p.type || `Photo #${idx + 1}`}` })}
                    >
                      <div style={{ padding: '6px 10px', fontSize: '0.75rem', fontWeight: '700', background: '#e2e8f0', color: '#475569', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{p.type || `Photo #${idx + 1}`}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--primary-color)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <ZoomIn size={12} /> Click to view
                        </span>
                      </div>
                      <div style={{ position: 'relative', overflow: 'hidden' }}>
                        <img src={p.url} alt={p.type || 'Doc Photo'} style={{ width: '100%', height: '140px', objectFit: 'cover' }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '20px', textAlign: 'center', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No photo images uploaded for this document entry.
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="modal-footer" style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn-secondary" onClick={() => setSelectedDoc(null)}>Close</button>

            <div style={{ display: 'flex', gap: '10px' }}>
              {!isVerified ? (
                <>
                  <button
                    style={{
                      backgroundColor: '#10b981',
                      color: '#fff',
                      border: 'none',
                      padding: '8px 16px',
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                    onClick={() => {
                      handleToggleDocumentVerification(selectedDoc.id, false);
                      setSelectedDoc(prev => ({ ...prev, is_verified: true }));
                    }}
                  >
                    <Check size={16} /> Approve & Verify
                  </button>
                </>
              ) : (
                <button
                  style={{
                    backgroundColor: '#fee2e2',
                    color: '#dc2626',
                    border: '1px solid #fca5a5',
                    padding: '8px 16px',
                    fontSize: '0.85rem',
                    fontWeight: '700',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  onClick={() => {
                    handleToggleDocumentVerification(selectedDoc.id, true);
                    setSelectedDoc(prev => ({ ...prev, is_verified: false }));
                  }}
                >
                  <ShieldAlert size={16} /> Revoke Verification
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 🖼️ In-App Image Lightbox Modal View */}
      {previewImage && (
        <div
          className="modal-overlay animate-fade"
          style={{ zIndex: 1100, backgroundColor: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(6px)' }}
          onClick={() => setPreviewImage(null)}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              background: '#ffffff',
              borderRadius: '16px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
              <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={18} color="var(--primary-color)" />
                {previewImage.title}
              </h4>
              <button
                onClick={() => setPreviewImage(null)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--text-main)',
                  transition: 'all 0.2s'
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ overflow: 'auto', textAlign: 'center' }}>
              <img
                src={previewImage.url}
                alt={previewImage.title}
                style={{ maxWidth: '82vw', maxHeight: '70vh', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)' }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
