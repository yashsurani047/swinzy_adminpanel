import React from 'react';
import { X } from 'lucide-react';

export default function CityModal({
  isOpen,
  isEdit = false,
  onClose,
  onSubmit,
  cityName,
  setCityName,
  cityDistrict,
  setCityDistrict,
  cityState,
  setCityState
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
        <div className="modal-header">
          <h3>{isEdit ? 'Edit Serviceable City' : 'Add Serviceable City'}</h3>
          <button className="btn-icon" onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-main)' }}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>City Name</label>
            <input
              type="text"
              className="search-input"
              style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
              placeholder="e.g. Ahmedabad"
              value={cityName}
              onChange={e => setCityName(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>District</label>
            <input
              type="text"
              className="search-input"
              style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
              placeholder="e.g. Ahmedabad"
              value={cityDistrict}
              onChange={e => setCityDistrict(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>State</label>
            <input
              type="text"
              className="search-input"
              style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
              placeholder="e.g. Gujarat"
              value={cityState}
              onChange={e => setCityState(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">{isEdit ? 'Save Changes' : 'Add City'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
