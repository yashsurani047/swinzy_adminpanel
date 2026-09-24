import React, { useState } from 'react';
import {
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  Briefcase,
  Truck,
  CheckCircle2,
  ArrowLeft,
  Send
} from 'lucide-react';
import { cityAdminService } from '../services/cityAdminService';

export default function CityAdminRegister({ onBackToLogin, onRequestSubmitted }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [cityName, setCityName] = useState('Vadodara');
  const [district, setDistrict] = useState('Vadodara');
  const [experience, setExperience] = useState('');
  const [capacity, setCapacity] = useState('');
  const [motivation, setMotivation] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !cityName || !password) {
      setFormError('Please fill in all required fields including a secure password.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long for security.');
      return;
    }
    setIsSubmitting(true);
    setFormError('');

    try {
      const record = await cityAdminService.submitCityAdminRequest({
        name,
        email,
        phone,
        password: password,
        city_name: cityName,
        district: district || cityName,
        experience,
        capacity,
        motivation
      });

      setSubmittedRecord(record);
      if (onRequestSubmitted) onRequestSubmitted(record);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-panel-left" style={{ background: 'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.15)', padding: '6px 14px', borderRadius: '20px', marginBottom: '20px', backdropFilter: 'blur(10px)' }}>
          <Building2 size={16} color="#fff" />
          <span style={{ fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.5px' }}>AUTHORITY DELEGATION</span>
        </div>
        <h1>APPLY FOR CITY ADMIN</h1>
        <p style={{ fontSize: '1.05rem', lineHeight: '1.6', opacity: 0.95, maxWidth: '460px' }}>
          Take full responsibility for managing homemade food kitchens, dispatch operations, and customer growth in your city.
        </p>

        <div style={{ marginTop: '24px' }}>
          <button
            type="button"
            onClick={onBackToLogin}
            style={{
              background: '#ffffff',
              color: '#ea580c',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 16px',
              fontSize: '0.85rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to City Admin Login</span>
          </button>
        </div>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card" style={{ maxWidth: '520px' }}>
          {submittedRecord ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: '#dcfce7',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px'
              }}>
                <CheckCircle2 size={32} />
              </div>
              <h2>Application Registered!</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Your request has been added to the Super Admin review queue for <strong>📍 {submittedRecord.city_name}</strong>.
              </p>

              <div style={{
                background: 'var(--bg-card-alt, #f8fafc)',
                border: '1px solid var(--border-color)',
                padding: '14px',
                borderRadius: '10px',
                marginBottom: '20px'
              }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>
                  City Admin Request Reference ID:
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#ea580c', letterSpacing: '1px', marginTop: '2px' }}>
                  {submittedRecord.request_id}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#d97706', fontWeight: '600', marginTop: '6px' }}>
                  ● Status: In Super Admin "Requests to City Admin" Tab (Pending Analysis & Approval)
                </div>
              </div>

              <button
                type="button"
                className="btn-primary"
                onClick={onBackToLogin}
                style={{ width: '100%', background: '#ea580c' }}
              >
                Return to City Admin Sign In
              </button>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{
                  background: 'rgba(234, 88, 12, 0.1)',
                  color: '#ea580c',
                  fontSize: '0.72rem',
                  fontWeight: '800',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  textTransform: 'uppercase'
                }}>
                  Registration Form
                </span>
              </div>
              <h2>Take City Responsibility</h2>
              <p style={{ marginBottom: '16px', fontSize: '0.85rem' }}>
                Submit your credentials to request administrative authorization for your city.
              </p>

              {formError && (
                <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.85rem' }}>
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group">
                    <label>Full Name *</label>
                    <div className="input-wrapper">
                      <User className="input-icon" size={16} />
                      <input
                        type="text"
                        placeholder="e.g. Yash Patel"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Login Email *</label>
                    <div className="input-wrapper">
                      <Mail className="input-icon" size={16} />
                      <input
                        type="email"
                        placeholder="partner@tiffinzy.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group">
                    <label>Phone Number *</label>
                    <div className="input-wrapper">
                      <Phone className="input-icon" size={16} />
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Target City Scope *</label>
                    <div className="input-wrapper">
                      <Building2 className="input-icon" size={16} />
                      <select
                        value={cityName}
                        onChange={e => {
                          setCityName(e.target.value);
                          setDistrict(e.target.value);
                        }}
                        style={{
                          width: '100%',
                          padding: '10px 10px 10px 36px',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-card)',
                          fontSize: '0.85rem',
                          fontWeight: '600'
                        }}
                      >
                        <option value="Vadodara">📍 Vadodara</option>
                        <option value="Rajkot">📍 Rajkot</option>
                        <option value="Bhavnagar">📍 Bhavnagar</option>
                        <option value="Jamnagar">📍 Jamnagar</option>
                        <option value="Gandhinagar">📍 Gandhinagar</option>
                        <option value="Junagadh">📍 Junagadh</option>
                        <option value="Surat">📍 Surat</option>
                        <option value="Ahmedabad">📍 Ahmedabad</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label>Create Portal Password *</label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" size={16} />
                    <input
                      type="password"
                      placeholder="Secret access password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Operations & Food Supply Experience</label>
                  <div className="input-wrapper">
                    <Briefcase className="input-icon" size={16} />
                    <input
                      type="text"
                      placeholder="e.g. 5 years managing food logistics & kitchen onboarding"
                      value={experience}
                      onChange={e => setExperience(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Office & Delivery Fleet Capacity</label>
                  <div className="input-wrapper">
                    <Truck className="input-icon" size={16} />
                    <input
                      type="text"
                      placeholder="e.g. Office space ready, 8 delivery riders team"
                      value={capacity}
                      onChange={e => setCapacity(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Commitment Statement for {cityName}</label>
                  <textarea
                    rows={2}
                    placeholder="Briefly describe your plan to manage kitchens, verify dishes, and ensure top quality..."
                    value={motivation}
                    onChange={e => setMotivation(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-card)',
                      fontSize: '0.85rem'
                    }}
                  />
                </div>

                <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: '#ea580c' }}>
                  <Send size={16} />
                  <span>{isSubmitting ? 'Submitting Application...' : 'Send Request to Super Admin'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
