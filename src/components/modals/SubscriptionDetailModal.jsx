import React from 'react';
import { X, Users, Phone, Mail, Store, UserCheck, Calendar, Info, ShieldCheck } from 'lucide-react';

export default function SubscriptionDetailModal({ selectedSubscription, setSelectedSubscription }) {
  if (!selectedSubscription) return null;

  return (
    <div className="modal-overlay" onClick={() => setSelectedSubscription(null)}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <h3>Subscription Details #{selectedSubscription.id}</h3>
          </div>
          <button className="modal-close" onClick={() => setSelectedSubscription(null)}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="modal-details-grid">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: '700' }}>{selectedSubscription.item_name}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Meal Type: {selectedSubscription.meal_type}</p>
              </div>
              <span className={`status-badge ${selectedSubscription.status === 'active' ? 'active' : 'inactive'}`} style={{ fontSize: '0.9rem', padding: '6px 12px' }}>
                {selectedSubscription.status}
              </span>
            </div>

            <div>
              <h4 className="detail-section-title">Consumer Information</h4>
              <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="detail-row">
                  <Users size={16} />
                  <span style={{ fontWeight: '600' }}>Name:</span>
                  <span>{selectedSubscription.user_name}</span>
                </div>
                <div className="detail-row">
                  <Phone size={16} />
                  <span style={{ fontWeight: '600' }}>Phone:</span>
                  <span>{selectedSubscription.user_phone || 'N/A'}</span>
                </div>
                <div className="detail-row">
                  <Mail size={16} />
                  <span style={{ fontWeight: '600' }}>Email:</span>
                  <span>{selectedSubscription.user_email || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="detail-section-title">Kitchen & Vendor Information</h4>
              <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="detail-row">
                  <Store size={16} />
                  <span style={{ fontWeight: '600' }}>Kitchen Name:</span>
                  <span>{selectedSubscription.kitchen_name}</span>
                </div>
                {selectedSubscription.vendor_name && (
                  <div className="detail-row">
                    <UserCheck size={16} />
                    <span style={{ fontWeight: '600' }}>Vendor Name:</span>
                    <span>{selectedSubscription.vendor_name}</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h4 className="detail-section-title">Subscription Plan Details</h4>
              <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="detail-row">
                  <Calendar size={16} />
                  <span style={{ fontWeight: '600' }}>Duration:</span>
                  <span>{selectedSubscription.total_days || selectedSubscription.total_meals} Days</span>
                </div>
                <div className="detail-row">
                  <Info size={16} />
                  <span style={{ fontWeight: '600' }}>Start Date:</span>
                  <span>{selectedSubscription.start_date || 'N/A'}</span>
                </div>
                <div className="detail-row">
                  <Info size={16} />
                  <span style={{ fontWeight: '600' }}>End Date:</span>
                  <span>{selectedSubscription.end_date || 'N/A'}</span>
                </div>
                <div className="detail-row">
                  <span style={{ fontSize: '0.95rem', fontWeight: '800', lineHeight: 1 }}>₹</span>
                  <span style={{ fontWeight: '600' }}>Total Amount:</span>
                  <span style={{ fontWeight: '700', color: 'var(--primary-color)' }}>₹{selectedSubscription.total_amount?.toLocaleString('en-IN')}</span>
                </div>
                <div className="detail-row">
                  <ShieldCheck size={16} />
                  <span style={{ fontWeight: '600' }}>Payment Status:</span>
                  <span style={{ textTransform: 'uppercase', fontWeight: '700', color: selectedSubscription.payment_status === 'paid' ? '#16a34a' : '#d97706' }}>
                    {selectedSubscription.payment_status}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setSelectedSubscription(null)}>Close</button>
        </div>
      </div>
    </div>
  );
}
