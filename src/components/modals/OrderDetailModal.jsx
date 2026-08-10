import React from 'react';
import { X, Users, Phone, MapPin } from 'lucide-react';

export default function CustomerDetailModal({ selectedOrder, setSelectedOrder }) {
  if (!selectedOrder) return null;

  return (
    <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
      <div className="modal-content" style={{ maxWidth: '650px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <h3>Order Details: #{selectedOrder.id}</h3>
          </div>
          <button className="modal-close" onClick={() => setSelectedOrder(null)}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxHeight: '75vh', overflowY: 'auto', padding: '24px' }}>

          {/* Order Status & Info */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ordered On</p>
              <h4 style={{ fontSize: '1rem', fontWeight: '600' }}>{selectedOrder.order_date || 'N/A'}</h4>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status</p>
              <span className={`status-badge ${selectedOrder.order_status || 'pending'}`} style={{ fontSize: '0.85rem', padding: '6px 12px' }}>
                {selectedOrder.order_status ? selectedOrder.order_status.replace('_', ' ').toUpperCase() : 'PENDING'}
              </span>
            </div>
          </div>

          {/* Customer details */}
          <div>
            <h4 className="detail-section-title">Customer Information</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Users size={16} color="var(--text-muted)" />
                <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Name:</span>
                <span style={{ fontSize: '0.9rem' }}>{selectedOrder.user_name || 'Platform Customer'}</span>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Phone size={16} color="var(--text-muted)" />
                <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Phone:</span>
                <span style={{ fontSize: '0.9rem' }}>{selectedOrder.user_phone || 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <MapPin size={16} color="var(--text-muted)" style={{ marginTop: '2px' }} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Delivery Address:</span>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    {selectedOrder.delivery_address || 'N/A'}, {selectedOrder.delivery_city || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Menu details */}
          <div>
            <h4 className="detail-section-title">Menu Item Ordered</h4>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', paddingTop: '10px' }}>
              {selectedOrder.item_image ? (
                <img
                  src={selectedOrder.item_image}
                  alt={selectedOrder.item_name}
                  style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'cover' }}
                />
              ) : (
                <div className="card-avatar" style={{ width: '80px', height: '80px', borderRadius: '12px', fontSize: '1.8rem' }}>
                  {selectedOrder.item_name ? selectedOrder.item_name[0].toUpperCase() : 'I'}
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>{selectedOrder.item_name}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Meal Type: {selectedOrder.meal_type || 'N/A'}</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Quantity: {selectedOrder.quantity || 1} x ₹{selectedOrder.item_price || '0.00'}</p>
              </div>
            </div>
          </div>

          {/* Subscription details */}
          {selectedOrder.is_subscription && (
            <div style={{ backgroundColor: 'rgba(var(--primary-rgb), 0.05)', padding: '16px', borderRadius: '12px', border: '1px dashed var(--primary-color)' }}>
              <h4 style={{ color: 'var(--primary-color)', fontSize: '0.95rem', fontWeight: '700', marginBottom: '8px' }}>Subscription Plan Details</h4>
              <p style={{ fontSize: '0.85rem' }}><strong>Duration:</strong> {selectedOrder.subscription_days ? `${selectedOrder.subscription_days} Days` : 'N/A'}</p>
              <p style={{ fontSize: '0.85rem', marginTop: '4px' }}><strong>Details:</strong> {selectedOrder.delivery_instructions}</p>
            </div>
          )}

          {/* Pricing breakdown */}
          <div>
            <h4 className="detail-section-title">Pricing Breakdown</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Base Total ({selectedOrder.quantity} x ₹{selectedOrder.item_price})</span>
                <span>₹{(parseFloat(selectedOrder.item_price || 0) * (selectedOrder.quantity || 1)).toFixed(2)}</span>
              </div>
              {parseFloat(selectedOrder.discount_amount || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#10b981' }}>
                  <span>Discount</span>
                  <span>-₹{selectedOrder.discount_amount}</span>
                </div>
              )}
              {parseFloat(selectedOrder.handling_fee || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Handling Fee</span>
                  <span>₹{selectedOrder.handling_fee}</span>
                </div>
              )}
              {parseFloat(selectedOrder.platform_fee || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Platform Fee</span>
                  <span>₹{selectedOrder.platform_fee}</span>
                </div>
              )}
              {parseFloat(selectedOrder.gst_amount || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>GST Tax</span>
                  <span>₹{selectedOrder.gst_amount}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '12px', fontWeight: '700', fontSize: '1.05rem' }}>
                <span>Gross Total</span>
                <span style={{ color: 'var(--primary-color)' }}>₹{selectedOrder.total_amount}</span>
              </div>
            </div>
          </div>

          {/* Payment details */}
          <div>
            <h4 className="detail-section-title">Payment Info</h4>
            <div style={{ display: 'flex', gap: '24px', paddingTop: '8px' }}>
              <div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Method</p>
                <span style={{ fontWeight: '600', fontSize: '0.9rem', textTransform: 'uppercase' }}>{selectedOrder.payment_method || 'Online'}</span>
              </div>
              <div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Payment Status</p>
                <span className={`status-badge ${selectedOrder.payment_status || 'pending'}`} style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                  {selectedOrder.payment_status || 'Pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          {(selectedOrder.cooking_instructions || selectedOrder.delivery_instructions) && (
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <h4 className="detail-section-title">Instructions</h4>
              {selectedOrder.cooking_instructions && (
                <div style={{ marginTop: '8px' }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Cooking Instructions</p>
                  <p style={{ fontSize: '0.9rem', fontStyle: 'italic' }}>"{selectedOrder.cooking_instructions}"</p>
                </div>
              )}
              {selectedOrder.delivery_instructions && !selectedOrder.is_subscription && (
                <div style={{ marginTop: '8px' }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Delivery Instructions</p>
                  <p style={{ fontSize: '0.9rem', fontStyle: 'italic' }}>"{selectedOrder.delivery_instructions}"</p>
                </div>
              )}
            </div>
          )}

        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setSelectedOrder(null)}>Close</button>
        </div>
      </div>
    </div>
  );
}
