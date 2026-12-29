import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Building2,
  User,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  ShieldCheck,
  CheckSquare,
  Square
} from 'lucide-react';
import { CITY_ADMIN_PERMISSIONS } from '../../services/cityAdminService';

const DEFAULT_CITY_OPTIONS = [
  'Rajkot',
  'Surat',
  'Ahmedabad',
  'Vadodara',
  'Bhavnagar',
  'Jamnagar',
  'Gandhinagar'
];

const sectionCardStyle = {
  background: '#f8fafc',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  padding: '16px',
  marginBottom: '16px'
};

const sectionHeadingStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '7px',
  fontSize: '0.78rem',
  fontWeight: '800',
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'var(--primary-color)',
  marginBottom: '12px'
};

const fieldLabelStyle = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: '700',
  color: '#1e293b',
  marginBottom: '6px'
};

const uniformInputStyle = {
  width: '100%',
  height: '42px',
  padding: '0 14px 0 38px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  background: '#ffffff',
  fontSize: '0.9rem',
  color: '#0f172a',
  boxSizing: 'border-box',
  outline: 'none'
};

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

  const allCitiesList = useMemo(
    () =>
      Array.from(
        new Set([
          ...availableCities.map(c => (typeof c === 'string' ? c : c.name)).filter(Boolean),
          ...DEFAULT_CITY_OPTIONS
        ])
      ),
    [availableCities]
  );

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
  }, [isOpen, editingAdmin, allCitiesList]);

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
    <div className="modal-backdrop animate-fade" onClick={onClose}>
      <div
        className="modal-container"
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '660px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)',
          overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            background: 'linear-gradient(135deg, #faf5ff 0%, #ffffff 100%)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '11px',
                background: 'linear-gradient(135deg, #6200ee, #4f46e5)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Building2 size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>
                {editingAdmin ? 'Edit City Admin Access' : 'Assign New City Admin'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Authorize an email address for OTP login and configure city jurisdiction permissions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: '#f1f5f9',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#475569',
              flexShrink: 0
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
          {error && (
            <div
              style={{
                background: '#fee2e2',
                color: '#b91c1c',
                border: '1px solid #fca5a5',
                borderRadius: '10px',
                padding: '10px 14px',
                fontSize: '0.85rem',
                marginBottom: '16px'
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} id="assign-city-admin-form">
            {/* Section 1: City & Email Access */}
            <div style={sectionCardStyle}>
              <div style={sectionHeadingStyle}>
                <Mail size={15} />
                <span>1. City Jurisdiction & OTP Login Email</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={fieldLabelStyle}>
                    Assigned City <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <div className="input-wrapper" style={{ margin: 0 }}>
                    <MapPin className="input-icon" size={16} />
                    <select
                      value={cityName}
                      onChange={e => setCityName(e.target.value)}
                      style={{ ...uniformInputStyle, cursor: 'pointer' }}
                    >
                      {allCitiesList.map(c => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="Custom">+ Other / Custom City...</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={fieldLabelStyle}>
                    City Admin Email Address <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <div className="input-wrapper" style={{ margin: 0 }}>
                    <Mail className="input-icon" size={16} />
                    <input
                      type="email"
                      placeholder="Enter City Admin email address"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      style={uniformInputStyle}
                    />
                  </div>
                </div>
              </div>

              {cityName === 'Custom' && (
                <div style={{ marginTop: '12px' }}>
                  <label style={fieldLabelStyle}>
                    Custom City Name <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <div className="input-wrapper" style={{ margin: 0 }}>
                    <Building2 className="input-icon" size={16} />
                    <input
                      type="text"
                      placeholder="Enter city name (e.g. Navsari, Anand)"
                      value={customCity}
                      onChange={e => setCustomCity(e.target.value)}
                      required
                      style={uniformInputStyle}
                    />
                  </div>
                </div>
              )}

              <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '10px 0 0' }}>
                The City Admin will enter this email on the City Portal and verify via a 6-digit OTP to sign in.
              </p>
            </div>

            {/* Section 2: Contact Details */}
            <div style={sectionCardStyle}>
              <div style={sectionHeadingStyle}>
                <User size={15} />
                <span>2. Admin Profile & Contact Details</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={fieldLabelStyle}>Contact Person Name</label>
                  <div className="input-wrapper" style={{ margin: 0 }}>
                    <User className="input-icon" size={16} />
                    <input
                      type="text"
                      placeholder="Enter full name"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      style={uniformInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={fieldLabelStyle}>Role Title</label>
                  <div className="input-wrapper" style={{ margin: 0 }}>
                    <Briefcase className="input-icon" size={16} />
                    <input
                      type="text"
                      placeholder="City Operations Director"
                      value={roleTitle}
                      onChange={e => setRoleTitle(e.target.value)}
                      style={uniformInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={fieldLabelStyle}>Phone Number</label>
                  <div className="input-wrapper" style={{ margin: 0 }}>
                    <Phone className="input-icon" size={16} />
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      style={uniformInputStyle}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Authorities Checklist */}
            <div style={{ ...sectionCardStyle, marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ ...sectionHeadingStyle, marginBottom: 0 }}>
                  <ShieldCheck size={15} />
                  <span>
                    3. Jurisdiction Authorities ({selectedPermissions.length}/{CITY_ADMIN_PERMISSIONS.length})
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', padding: 0 }}
                  >
                    Select All
                  </button>
                  <span style={{ color: '#cbd5e1' }}>|</span>
                  <button
                    type="button"
                    onClick={handleDeselectAll}
                    style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', padding: 0 }}
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '8px'
                }}
              >
                {CITY_ADMIN_PERMISSIONS.map(perm => {
                  const isChecked = selectedPermissions.includes(perm.id);
                  return (
                    <button
                      key={perm.id}
                      type="button"
                      onClick={() => togglePermission(perm.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '9px 11px',
                        borderRadius: '8px',
                        background: isChecked ? '#f5f3ff' : '#ffffff',
                        border: `1px solid ${isChecked ? '#c4b5fd' : '#e2e8f0'}`,
                        cursor: 'pointer',
                        textAlign: 'left',
                        width: '100%'
                      }}
                    >
                      {isChecked ? (
                        <CheckSquare size={16} color="var(--primary-color)" style={{ flexShrink: 0 }} />
                      ) : (
                        <Square size={16} color="#94a3b8" style={{ flexShrink: 0 }} />
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: '700',
                            color: isChecked ? 'var(--primary-color)' : '#1e293b'
                          }}
                        >
                          {perm.label}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{perm.category}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 24px',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '10px',
            background: '#f8fafc'
          }}
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={isSaving}
            style={{ padding: '9px 16px', fontSize: '0.86rem' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="assign-city-admin-form"
            className="btn-primary"
            disabled={isSaving}
            style={{
              padding: '9px 18px',
              fontSize: '0.86rem',
              fontWeight: '700',
              width: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px'
            }}
          >
            <ShieldCheck size={16} />
            <span>{isSaving ? 'Saving...' : editingAdmin ? 'Save Changes' : 'Assign City Admin'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
