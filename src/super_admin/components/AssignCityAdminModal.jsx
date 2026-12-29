import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  User,
  Mail,
  Phone,
  ShieldCheck,
  CheckSquare,
  Square
} from 'lucide-react';
import { CITY_ADMIN_PERMISSIONS } from '../../services/cityAdminService';

export default function AssignCityAdminModal({
  isOpen,
  onClose,
  onSave,
  editingAdmin = null,
  availableCities = []
}) {
  const [cityName, setCityName] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [roleTitle, setRoleTitle] = useState('City Operations Director');
  const [selectedPermissions, setSelectedPermissions] = useState(
    CITY_ADMIN_PERMISSIONS.map(p => p.id)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // Default popular cities list if availableCities is empty
  const defaultCityOptions = ['Rajkot', 'Surat', 'Ahmedabad', 'Vadodara', 'Bhavnagar', 'Jamnagar', 'Gandhinagar'];
  const allCitiesList = Array.from(new Set([
    ...availableCities.map(c => typeof c === 'string' ? c : c.name).filter(Boolean),
    ...defaultCityOptions
  ]));

  useEffect(() => {
    if (isOpen) {
      if (editingAdmin) {
        setCityName(editingAdmin.city_name || '');
        setCustomCity('');
        setName(editingAdmin.name || '');
        setEmail(editingAdmin.email || '');
        setPhone(editingAdmin.phone || '');
        setRoleTitle(editingAdmin.role_title || 'City Operations Director');
        setSelectedPermissions(editingAdmin.permissions || CITY_ADMIN_PERMISSIONS.map(p => p.id));
      } else {
        setCityName(allCitiesList[0] || 'Rajkot');
        setCustomCity('');
        setName('');
        setEmail('');
        setPhone('');
        setRoleTitle('City Operations Director');
        setSelectedPermissions(CITY_ADMIN_PERMISSIONS.map(p => p.id));
      }
      setError('');
      setIsSaving(false);
    }
  }, [isOpen, editingAdmin]);

  const togglePermission = (permId) => {
    setSelectedPermissions(prev =>
      prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]
    );
  };

  const handleSelectAll = () => setSelectedPermissions(CITY_ADMIN_PERMISSIONS.map(p => p.id));
  const handleDeselectAll = () => setSelectedPermissions([]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalCity = cityName === 'Custom' ? customCity.trim() : cityName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!finalCity) {
      setError('Please specify an authorized city jurisdiction.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('A valid City Admin email address is required for OTP portal login.');
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      await onSave({
        city_name: finalCity,
        email: cleanEmail,
        username: cleanEmail.split('@')[0],
        name: name.trim() || `${finalCity} City Admin`,
        phone: phone.trim(),
        role_title: roleTitle.trim() || 'City Operations Director',
        permissions: selectedPermissions
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save City Admin details.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop animate-fade" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 1100 }}>
      <div
        className="modal-container"
        style={{
          background: 'var(--bg-card)',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '680px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
          border: '1px solid var(--border-color)'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'var(--bg-card-alt, #faf5ff)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #6200ee, #3700b3)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Building2 size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', color: 'var(--text-main)' }}>
                {editingAdmin ? 'Edit City Admin Access' : 'Assign New City Admin'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Super Admin exclusive: Authorize a City Admin email (OTP login) and city jurisdiction.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
          {error && (
            <div style={{
              background: '#fee2e2',
              color: '#b91c1c',
              border: '1px solid #fca5a5',
              borderRadius: '8px',
              padding: '10px 14px',
              fontSize: '0.85rem',
              marginBottom: '18px'
            }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} id="assign-city-admin-form">
            {/* City Selection */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '6px' }}>
                Assigned City Jurisdiction <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <select
                  value={cityName}
                  onChange={e => setCityName(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-card)',
                    fontSize: '0.9rem',
                    fontWeight: '600'
                  }}
                >
                  {allCitiesList.map(c => (
                    <option key={c} value={c}>📍 {c}</option>
                  ))}
                  <option value="Custom">+ Other / Custom City...</option>
                </select>
              </div>

              {cityName === 'Custom' && (
                <div style={{ marginTop: '10px' }}>
                  <input
                    type="text"
                    placeholder="Enter city name (e.g. Navsari, Anand)..."
                    value={customCity}
                    onChange={e => setCustomCity(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-card)'
                    }}
                  />
                </div>
              )}
            </div>

            {/* Authorized Login Email Group */}
            <div style={{
              background: 'var(--bg-card-alt, #f8fafc)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: '800', color: 'var(--primary-color)', marginBottom: '6px' }}>
                <Mail size={16} />
                <span>AUTHORIZED CITY PORTAL EMAIL (OTP LOGIN)</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0 0 12px' }}>
                The City Admin will enter this email on the City Portal and receive a 6-digit verification OTP to sign in.
              </p>

              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '4px' }}>
                City Admin Email Address <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div className="input-wrapper" style={{ margin: 0 }}>
                <Mail className="input-icon" size={15} />
                <input
                  type="email"
                  placeholder="Enter City Admin email address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Admin Personnel Profile Details */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '4px' }}>
                  Admin Contact Person Name
                </label>
                <div className="input-wrapper" style={{ margin: 0 }}>
                  <User className="input-icon" size={15} />
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Patel"
                    value={name}
                    onChange={e => setName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '4px' }}>
                  Role Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. City Operations Lead"
                  value={roleTitle}
                  onChange={e => setRoleTitle(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-card)'
                  }}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '4px' }}>
                  Phone Number
                </label>
                <div className="input-wrapper" style={{ margin: 0 }}>
                  <Phone className="input-icon" size={15} />
                  <input
                    type="tel"
                    placeholder="e.g. +91 98250 12345"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Authorities Checklist */}
            <div style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: '800', color: 'var(--text-main)' }}>
                  DELEGATED JURISDICTION AUTHORITIES ({selectedPermissions.length}/{CITY_ADMIN_PERMISSIONS.length})
                </span>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Select All
                  </button>
                  <span style={{ color: 'var(--border-color)' }}>|</span>
                  <button
                    type="button"
                    onClick={handleDeselectAll}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '8px',
                maxHeight: '190px',
                overflowY: 'auto',
                border: '1px solid var(--border-color)',
                borderRadius: '10px',
                padding: '10px',
                background: 'var(--bg-card-alt, #fafafa)'
              }}>
                {CITY_ADMIN_PERMISSIONS.map(perm => {
                  const isChecked = selectedPermissions.includes(perm.id);
                  return (
                    <div
                      key={perm.id}
                      onClick={() => togglePermission(perm.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 8px',
                        borderRadius: '6px',
                        background: isChecked ? '#f3e8ff' : '#ffffff',
                        border: `1px solid ${isChecked ? '#c084fc' : 'var(--border-color)'}`,
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}
                    >
                      {isChecked ? (
                        <CheckSquare size={16} color="var(--primary-color)" />
                      ) : (
                        <Square size={16} color="var(--text-muted)" />
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: '700', color: isChecked ? 'var(--primary-color)' : 'var(--text-main)' }}>
                          {perm.label}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                          {perm.category}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px',
          background: 'var(--bg-card-alt, #fafafa)'
        }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={isSaving}
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="assign-city-admin-form"
            className="btn-primary"
            disabled={isSaving}
            style={{
              padding: '8px 20px',
              fontSize: '0.85rem',
              fontWeight: '700',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <ShieldCheck size={16} />
            <span>{isSaving ? 'Saving...' : (editingAdmin ? 'Save Changes' : 'Assign City Admin')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
