import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, CheckSquare, Square, Building2, Mail, Phone, Lock, User, Sparkles } from 'lucide-react';
import { ALL_PERMISSIONS } from '../../services/partnerService';

export default function PartnerModal({
  isOpen,
  isEdit = false,
  partner = null,
  citiesList = [],
  onClose,
  onSubmit
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [roleTitle, setRoleTitle] = useState('City Franchise Partner');
  const [isActive, setIsActive] = useState(true);
  const [selectedPermissions, setSelectedPermissions] = useState([]);

  useEffect(() => {
    if (isOpen) {
      if (isEdit && partner) {
        setName(partner.name || '');
        setEmail(partner.email || '');
        setPhone(partner.phone || '');
        setPassword(partner.password || '');
        setCity(partner.city || (citiesList[0]?.name || 'Surat'));
        setDistrict(partner.district || '');
        setRoleTitle(partner.role_title || 'City Franchise Partner');
        setIsActive(partner.is_active !== undefined ? partner.is_active : true);
        setSelectedPermissions(partner.permissions || ALL_PERMISSIONS.map(p => p.id));
      } else {
        setName('');
        setEmail('');
        setPhone('');
        setPassword('password123');
        setCity(citiesList[0]?.name || 'Surat');
        setDistrict(citiesList[0]?.district || 'Surat');
        setRoleTitle('City Franchise Partner');
        setIsActive(true);
        // Default to all permissions for new partner
        setSelectedPermissions(ALL_PERMISSIONS.map(p => p.id));
      }
    }
  }, [isOpen, isEdit, partner, citiesList]);

  if (!isOpen) return null;

  const handleCityChange = (cityName) => {
    setCity(cityName);
    const found = citiesList.find(c => c.name === cityName);
    if (found) {
      setDistrict(found.district || cityName);
    }
  };

  const togglePermission = (permId) => {
    setSelectedPermissions(prev =>
      prev.includes(permId)
        ? prev.filter(p => p !== permId)
        : [...prev, permId]
    );
  };

  const handleSelectAll = () => {
    setSelectedPermissions(ALL_PERMISSIONS.map(p => p.id));
  };

  const handleDeselectAll = () => {
    setSelectedPermissions([]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email || !city) {
      alert('Please fill in required fields (Name, Email, Assigned City)');
      return;
    }

    const partnerData = {
      name,
      email,
      phone,
      password: password || 'password123',
      city,
      district: district || city,
      role_title: roleTitle,
      is_active: isActive,
      permissions: selectedPermissions,
    };

    onSubmit(partnerData);
  };

  // Group permissions by category
  const categories = Array.from(new Set(ALL_PERMISSIONS.map(p => p.category)));

  return (
    <div className="modal-backdrop animate-fade" onClick={onClose}>
      <div
        className="modal-content animate-slide-up"
        style={{ maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: 'rgba(255, 107, 0, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary-color)'
            }}>
              <ShieldCheck size={24} />
            </div>
            <div>
              <h3>{isEdit ? 'Configure City Partner & Authorities' : 'Register New City Partner / Sub-Admin'}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Assign city scope and designate customized administrative authorities.
              </p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '20px 0 10px' }}>
          {/* Basic Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div className="form-group">
              <label>Partner / Sub-Admin Name *</label>
              <div className="input-wrapper">
                <User className="input-icon" size={18} />
                <input
                  type="text"
                  placeholder="e.g. Rajesh Patel"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Login Email Address *</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={18} />
                <input
                  type="email"
                  placeholder="partner@tiffinzy.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Contact Phone</label>
              <div className="input-wrapper">
                <Phone className="input-icon" size={18} />
                <input
                  type="text"
                  placeholder="+91 98250 12345"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Portal Password / PIN *</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={18} />
                <input
                  type="text"
                  placeholder="Secret access password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* City Assignment & Role Title */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div className="form-group">
              <label>Assigned City Scope *</label>
              <div className="input-wrapper">
                <Building2 className="input-icon" size={18} />
                <select
                  value={city}
                  onChange={e => handleCityChange(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 40px',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-card)',
                    fontSize: '0.9rem',
                    fontWeight: '600'
                  }}
                  required
                >
                  {citiesList.map(c => (
                    <option key={c.id || c.name} value={c.name}>
                      📍 {c.name} {c.district ? `(${c.district})` : ''}
                    </option>
                  ))}
                  {/* Fallbacks if citiesList is empty */}
                  {citiesList.length === 0 && (
                    <>
                      <option value="Surat">📍 Surat</option>
                      <option value="Ahmedabad">📍 Ahmedabad</option>
                      <option value="Vadodara">📍 Vadodara</option>
                      <option value="Rajkot">📍 Rajkot</option>
                      <option value="Gandhinagar">📍 Gandhinagar</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Role / Position Title</label>
              <div className="input-wrapper">
                <Sparkles className="input-icon" size={18} />
                <input
                  type="text"
                  placeholder="e.g. City Franchise Director"
                  value={roleTitle}
                  onChange={e => setRoleTitle(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Access Authorization Status</label>
              <div style={{ display: 'flex', alignItems: 'center', height: '42px', gap: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0, fontWeight: '600' }}>
                  <input
                    type="radio"
                    name="partner_status"
                    checked={isActive}
                    onChange={() => setIsActive(true)}
                  />
                  <span style={{ color: '#16a34a' }}>● Active & Authorized</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0, fontWeight: '600' }}>
                  <input
                    type="radio"
                    name="partner_status"
                    checked={!isActive}
                    onChange={() => setIsActive(false)}
                  />
                  <span style={{ color: '#dc2626' }}>● Suspended / Blocked</span>
                </label>
              </div>
            </div>
          </div>

          {/* Granular Authority Matrix */}
          <div style={{
            background: 'var(--bg-card-alt, #f8fafc)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '16px 20px',
            marginTop: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'var(--text-main)' }}>
                  Delegated Authorities & Permission Matrix
                </h4>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Selected modules will be accessible to this partner for <strong style={{ color: 'var(--primary-color)' }}>{city || 'their assigned city'}</strong>.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleSelectAll}
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    background: '#e0f2fe',
                    color: '#0284c7',
                    border: '1px solid #bae6fd',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  Grant All
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    background: '#f1f5f9',
                    color: '#64748b',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  Revoke All
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {categories.map(category => (
                <div key={category}>
                  <div style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.5px' }}>
                    {category} Permissions
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                    {ALL_PERMISSIONS.filter(p => p.category === category).map(perm => {
                      const isChecked = selectedPermissions.includes(perm.id);
                      return (
                        <div
                          key={perm.id}
                          onClick={() => togglePermission(perm.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            padding: '10px 12px',
                            background: isChecked ? 'rgba(255, 107, 0, 0.05)' : '#ffffff',
                            border: `1px solid ${isChecked ? 'var(--primary-color)' : 'var(--border-color)'}`,
                            borderRadius: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ marginTop: '2px', color: isChecked ? 'var(--primary-color)' : 'var(--text-muted)' }}>
                            {isChecked ? <CheckSquare size={18} /> : <Square size={18} />}
                          </div>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: '600', color: isChecked ? 'var(--text-main)' : 'var(--text-muted)' }}>
                              {perm.label}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: '1.2' }}>
                              {perm.description}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <ShieldCheck size={18} />
              <span>{isEdit ? 'Save Changes & Update Authority' : 'Create & Authorize Partner'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
