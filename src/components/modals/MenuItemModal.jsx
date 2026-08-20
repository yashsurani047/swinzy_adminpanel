import React from 'react';
import { X, Utensils } from 'lucide-react';

export default function MenuItemModal({
  selectedItem,
  setSelectedItem,
  handleToggleItemVerification
}) {
  if (!selectedItem) return null;

  const basePrice = parseFloat(selectedItem.price) || 0;
  const discountPrice = parseFloat(selectedItem.discount_price) || 0;
  let discountPercentage = 0;

  if (basePrice > 0 && discountPrice > 0 && discountPrice < basePrice) {
    const calculated = ((basePrice - discountPrice) / basePrice) * 100;
    discountPercentage = Number.isInteger(calculated) ? calculated : parseFloat(calculated.toFixed(1));
  } else if (selectedItem.discount_percentage) {
    const parsed = parseFloat(selectedItem.discount_percentage);
    discountPercentage = Number.isInteger(parsed) ? parsed : parseFloat(parsed.toFixed(1));
  }

  return (
    <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
      <div className="modal-content" style={{ maxWidth: '650px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <h3>Food Item Profile & Catalog Specifications</h3>
          </div>
          <button className="modal-close" onClick={() => setSelectedItem(null)}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="modal-details-grid" style={{ gap: '16px' }}>
            <div className="menu-image-container" style={{ height: '220px', borderRadius: '12px', overflow: 'hidden' }}>
              {selectedItem.photos && selectedItem.photos.length > 0 ? (
                <img
                  src={selectedItem.photos[0]}
                  alt={selectedItem.item_name || selectedItem.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div className="menu-image-placeholder">
                  <Utensils size={40} color="var(--text-muted)" />
                  <span>Food Image not uploaded</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '800', margin: 0 }}>
                  {selectedItem.item_name || selectedItem.name || 'Unnamed Item'}
                </h2>
                <p style={{ color: 'var(--primary-color)', fontWeight: '700', fontSize: '0.95rem', marginTop: '4px' }}>
                  🍳 {selectedItem.restaurant_name || selectedItem.kitchen_name || 'Kitchen Partner'}
                  {selectedItem.vendor_phone && <span style={{ color: 'var(--text-muted)', fontWeight: 'normal', fontSize: '0.85rem' }}> ({selectedItem.vendor_phone})</span>}
                </p>
              </div>
              <span className={`status-badge ${selectedItem.is_verified ? 'true' : 'false'}`}>
                {selectedItem.is_verified ? 'Approved' : 'Pending Verification'}
              </span>
            </div>

            {/* Price & Discount Card */}
            <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Base Price</span>
                <span style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--primary-color)' }}>₹{selectedItem.price}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Discount Price</span>
                <span style={{ fontSize: '1.4rem', fontWeight: '800', color: selectedItem.discount_price ? '#16a34a' : 'var(--text-muted)' }}>
                  {selectedItem.discount_price ? `₹${selectedItem.discount_price}` : 'N/A'}
                </span>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Discount %</span>
                <span style={{ fontSize: '1.4rem', fontWeight: '800', color: discountPercentage > 0 ? '#16a34a' : 'var(--text-muted)' }}>
                  {discountPercentage > 0 ? `${discountPercentage}%` : '0%'}
                </span>
              </div>
            </div>

            {/* Meal & Dietary Badges */}
            <div>
              <h4 className="detail-section-title">Meal & Dietary Categories</h4>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '6px' }}>
                <span style={{ background: 'var(--primary-light)', color: 'var(--primary-color)', padding: '6px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '0.85rem' }}>
                  Meal: {selectedItem.meal_type || 'General'}
                </span>
                {Array.isArray(selectedItem.dietary_categories) && selectedItem.dietary_categories.length > 0 ? (
                  selectedItem.dietary_categories.map((cat, idx) => (
                    <span key={idx} style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', padding: '6px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '0.85rem' }}>
                      🌱 {cat}
                    </span>
                  ))
                ) : selectedItem.category ? (
                  <span style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', padding: '6px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '0.85rem' }}>
                    🌱 {selectedItem.category}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Fulfillment & Booking Window */}
            <div>
              <h4 className="detail-section-title">Fulfillment & Booking Specifications</h4>
              <div className="card-details" style={{ fontSize: '0.85rem', marginTop: '6px' }}>
                <div className="detail-row">
                  <span style={{ fontWeight: '700' }}>Service Options:</span>
                  <span>
                    {selectedItem.is_pickup ? '✅ Pickup Allowed ' : '❌ No Pickup '} | {selectedItem.is_delivery ? '✅ Delivery Allowed ' : '❌ No Delivery '} | {selectedItem.is_subscribable ? '✅ Subscribable Plan' : '❌ Single Orders Only'}
                  </span>
                </div>
                <div className="detail-row">
                  <span style={{ fontWeight: '700' }}>Booking Window:</span>
                  <span>⏰ {selectedItem.booking_opens_at || '00:00'} to {selectedItem.booking_closes_at || '23:59'}</span>
                </div>
                <div className="detail-row">
                  <span style={{ fontWeight: '700' }}>Daily Capacity:</span>
                  <span>📦 Max {selectedItem.max_quantity || 50} Portions / Day</span>
                </div>
                {Array.isArray(selectedItem.available_days) && selectedItem.available_days.length > 0 && (
                  <div className="detail-row">
                    <span style={{ fontWeight: '700' }}>Available Days:</span>
                    <span>🗓️ {selectedItem.available_days.join(', ')}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Ingredients */}
            {selectedItem.ingredients && (
              <div>
                <h4 className="detail-section-title">Ingredients</h4>
                <p style={{ color: 'var(--text-main)', fontSize: '0.9rem', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', marginTop: '4px' }}>
                  {selectedItem.ingredients}
                </p>
              </div>
            )}

            {/* Description */}
            <div>
              <h4 className="detail-section-title">Item Description</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
                {selectedItem.description || 'No description provided by kitchen partner.'}
              </p>
            </div>

            {/* Admin Approval Switch */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontWeight: '700', fontSize: '0.95rem', display: 'block' }}>Listing Approval Status</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Approve or reject this item for live client mobile apps</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={selectedItem.is_verified || false}
                  onChange={() => {
                    handleToggleItemVerification(selectedItem.id, selectedItem.is_verified);
                    setSelectedItem({ ...selectedItem, is_verified: !selectedItem.is_verified });
                  }}
                />
                <span className="slider"></span>
              </label>
            </div>

          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setSelectedItem(null)}>Close</button>
        </div>
      </div>
    </div>
  );
}
