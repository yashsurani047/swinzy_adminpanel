import React, { useState } from 'react';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  Building2, 
  UserCheck, 
  AlertCircle, 
  ArrowRight,
  Search,
  CheckCircle2,
  Briefcase,
  Truck,
  Award,
  Phone,
  User,
  Send,
  Calendar,
  Video
} from 'lucide-react';
import { API_BASE } from '../services/api';
import { partnerService, ONBOARDING_STAGES } from '../services/partnerService';

export default function Login({ onLoginSuccess }) {
  // Navigation mode: 'signin' | 'apply' | 'track'
  const [activeMode, setActiveMode] = useState('signin');

  // Sign In State
  const [loginRole, setLoginRole] = useState('super_admin'); // 'super_admin' | 'city_partner'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Application Form State
  const [appName, setAppName] = useState('');
  const [appEmail, setAppEmail] = useState('');
  const [appPhone, setAppPhone] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [appCity, setAppCity] = useState('Vadodara');
  const [appRoleTitle, setAppRoleTitle] = useState('City Franchise Director');
  const [appExperience, setAppExperience] = useState('');
  const [appCapacity, setAppCapacity] = useState('');
  const [appMotivation, setAppMotivation] = useState('');
  const [applicationSuccess, setApplicationSuccess] = useState(null);
  const [isSubmittingApp, setIsSubmittingApp] = useState(false);
  const [appFormError, setAppFormError] = useState('');

  // Status Tracker State
  const [trackQuery, setTrackQuery] = useState('');
  const [trackedApplicant, setTrackedApplicant] = useState(null);
  const [trackSearched, setTrackSearched] = useState(false);

  // Handle Login
  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      setAuthError('Please fill in both email and password.');
      return;
    }
    setIsLoggingIn(true);
    setAuthError('');

    if (loginRole === 'city_partner') {
      setTimeout(() => {
        const result = partnerService.authenticatePartner(email, password);
        if (result.success) {
          const partnerData = result.partner;
          partnerService.setCurrentPartner(partnerData);
          localStorage.setItem('admin_isLoggedIn', 'true');
          localStorage.setItem('admin_role', 'city_partner');
          localStorage.setItem('admin_user', JSON.stringify({
            id: partnerData.id,
            name: partnerData.name,
            email: partnerData.email,
            role: 'city_partner',
            city: partnerData.city,
            permissions: partnerData.permissions
          }));
          if (!localStorage.getItem('admin_token')) {
            localStorage.setItem('admin_token', 'demo_partner_token_' + partnerData.id);
          }
          onLoginSuccess(partnerData, 'demo_partner_token_' + partnerData.id, partnerData);
        } else {
          setAuthError(result.error || 'Invalid City Partner credentials.');
        }
        setIsLoggingIn(false);
      }, 400);
      return;
    }

    // Super Admin Login
    try {
      const response = await fetch(`${API_BASE}/admin/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        partnerService.setCurrentPartner(null);
        localStorage.setItem('admin_isLoggedIn', 'true');
        localStorage.setItem('admin_role', 'super_admin');
        localStorage.setItem('admin_user', JSON.stringify(data.data));
        localStorage.setItem('admin_token', data.access_token);
        onLoginSuccess(data.data, data.access_token, null);
      } else {
        if (email.toLowerCase() === 'admin@tiffinzy.com' && password === 'admin123') {
          const fallbackAdmin = { id: 1, name: 'Master Super Admin', email: 'admin@tiffinzy.com', role: 'super_admin' };
          partnerService.setCurrentPartner(null);
          localStorage.setItem('admin_isLoggedIn', 'true');
          localStorage.setItem('admin_role', 'super_admin');
          localStorage.setItem('admin_user', JSON.stringify(fallbackAdmin));
          localStorage.setItem('admin_token', 'demo_super_admin_token');
          onLoginSuccess(fallbackAdmin, 'demo_super_admin_token', null);
        } else {
          setAuthError(data.error || 'Invalid Super Admin credentials');
        }
      }
    } catch (err) {
      if (email.toLowerCase() === 'admin@tiffinzy.com' && (password === 'admin123' || password === 'admin')) {
        const fallbackAdmin = { id: 1, name: 'Master Super Admin', email: 'admin@tiffinzy.com', role: 'super_admin' };
        partnerService.setCurrentPartner(null);
        localStorage.setItem('admin_isLoggedIn', 'true');
        localStorage.setItem('admin_role', 'super_admin');
        localStorage.setItem('admin_user', JSON.stringify(fallbackAdmin));
        localStorage.setItem('admin_token', 'demo_super_admin_token');
        onLoginSuccess(fallbackAdmin, 'demo_super_admin_token', null);
      } else {
        setAuthError('Connection error: ' + err.message + '. (Tip: use demo chips below)');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Application Submit
  const handleApplicationSubmit = (e) => {
    e.preventDefault();
    if (!appName || !appEmail || !appCity) {
      setAppFormError('Please fill in required fields (Name, Email, Target City).');
      return;
    }
    setIsSubmittingApp(true);
    setAppFormError('');

    try {
      const newApplicant = partnerService.submitPartnerApplication({
        name: appName,
        email: appEmail,
        phone: appPhone,
        password: appPassword || 'password123',
        city: appCity,
        role_title: appRoleTitle,
        experience: appExperience,
        capacity: appCapacity,
        motivation: appMotivation
      });

      setApplicationSuccess(newApplicant);
    } catch (err) {
      setAppFormError(err.message);
    } finally {
      setIsSubmittingApp(false);
    }
  };

  // Handle Track Query
  const handleTrackSubmit = (e) => {
    if (e) e.preventDefault();
    if (!trackQuery) return;
    setTrackSearched(true);
    const applicant = partnerService.getApplicationStatus(trackQuery);
    setTrackedApplicant(applicant || null);
  };

  const fillCredentials = (role, em, pw) => {
    setActiveMode('signin');
    setLoginRole(role);
    setEmail(em);
    setPassword(pw);
    setAuthError('');
  };

  return (
    <div className="auth-container">
      {/* Left Branding Panel */}
      <div className="auth-panel-left">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.15)', padding: '6px 14px', borderRadius: '20px', marginBottom: '20px', backdropFilter: 'blur(10px)' }}>
          <Building2 size={16} color="#fff" />
          <span style={{ fontSize: '0.85rem', fontWeight: '700', letterSpacing: '0.5px' }}>MULTI-TIER CITY GOVERNANCE</span>
        </div>
        <h1>TIFFINZY</h1>
        <p style={{ fontSize: '1.05rem', lineHeight: '1.6', opacity: 0.95, maxWidth: '480px' }}>
          The Premier Homemade Food Delivery Network. Super Admin delegates city governance through a structured multi-round verification pipeline.
        </p>

        {/* 5-Round Lifecycle Roadmap on Left Panel */}
        <div style={{ marginTop: '26px', background: 'rgba(255, 255, 255, 0.1)', padding: '18px 20px', borderRadius: '16px', backdropFilter: 'blur(8px)', textAlign: 'left', maxWidth: '480px', width: '100%' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px', color: '#ffedd5' }}>
            🏆 City Partner Onboarding Lifecycle:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>1</div>
              <span><strong>Take Responsibility:</strong> Submit City Franchise Application</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>2</div>
              <span><strong>Interview Round:</strong> Operational readiness & screening</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>3</div>
              <span><strong>Strategy Meeting:</strong> City expansion roadmap & fleet</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>4</div>
              <span><strong>Final Round:</strong> Compliance & agreement sign-off</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>5</div>
              <span><strong>Authority Granted:</strong> Super Admin unlocks City Portal access</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Interactive Form Panel */}
      <div className="auth-panel-right">
        <div className="auth-card" style={{ maxWidth: activeMode === 'apply' ? '540px' : '460px', width: '100%' }}>
          
          {/* Top Mode Selector Tabs */}
          <div style={{
            display: 'flex',
            background: 'var(--bg-card-alt, #f1f5f9)',
            padding: '4px',
            borderRadius: '12px',
            marginBottom: '20px',
            border: '1px solid var(--border-color)'
          }}>
            <button
              type="button"
              onClick={() => { setActiveMode('signin'); setAuthError(''); }}
              style={{
                flex: 1,
                padding: '8px 10px',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: '700',
                cursor: 'pointer',
                background: activeMode === 'signin' ? '#ffffff' : 'transparent',
                color: activeMode === 'signin' ? 'var(--primary-color)' : 'var(--text-muted)',
                boxShadow: activeMode === 'signin' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setActiveMode('apply'); setAppFormError(''); setApplicationSuccess(null); }}
              style={{
                flex: 1,
                padding: '8px 10px',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: '700',
                cursor: 'pointer',
                background: activeMode === 'apply' ? '#ffffff' : 'transparent',
                color: activeMode === 'apply' ? 'var(--primary-color)' : 'var(--text-muted)',
                boxShadow: activeMode === 'apply' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              Take Responsibility
            </button>
            <button
              type="button"
              onClick={() => { setActiveMode('track'); setTrackSearched(false); }}
              style={{
                flex: 1,
                padding: '8px 10px',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: '700',
                cursor: 'pointer',
                background: activeMode === 'track' ? '#ffffff' : 'transparent',
                color: activeMode === 'track' ? 'var(--primary-color)' : 'var(--text-muted)',
                boxShadow: activeMode === 'track' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              Track Application
            </button>
          </div>

          {/* MODE 1: SIGN IN */}
          {activeMode === 'signin' && (
            <>
              {/* Role Sub-Selector (Super Admin vs Authorized Partner) */}
              <div style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '16px',
                background: 'rgba(0,0,0,0.03)',
                padding: '3px',
                borderRadius: '8px'
              }}>
                <button
                  type="button"
                  onClick={() => { setLoginRole('super_admin'); setAuthError(''); }}
                  style={{
                    flex: 1,
                    padding: '6px',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    background: loginRole === 'super_admin' ? 'var(--primary-color)' : 'transparent',
                    color: loginRole === 'super_admin' ? '#ffffff' : 'var(--text-muted)'
                  }}
                >
                  👑 Master Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginRole('city_partner'); setAuthError(''); }}
                  style={{
                    flex: 1,
                    padding: '6px',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    background: loginRole === 'city_partner' ? 'var(--primary-color)' : 'transparent',
                    color: loginRole === 'city_partner' ? '#ffffff' : 'var(--text-muted)'
                  }}
                >
                  📍 Authorized City Partner
                </button>
              </div>

              <h2>{loginRole === 'super_admin' ? 'Super Admin Portal' : 'Authorized Partner Portal'}</h2>
              <p style={{ marginBottom: '16px', fontSize: '0.85rem' }}>
                {loginRole === 'super_admin'
                  ? 'Master administrative credentials for global platform governance'
                  : 'City franchisee credentials (access unlocks once all onboarding rounds are approved)'}
              </p>

              {authError && (
                <div style={{
                  backgroundColor: '#fee2e2',
                  color: '#b91c1c',
                  border: '1px solid #fca5a5',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  marginBottom: '16px',
                  fontWeight: '500',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  lineHeight: '1.4'
                }}>
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <span>{authError}</span>
                    {loginRole === 'city_partner' && (
                      <div style={{ marginTop: '6px' }}>
                        <button
                          type="button"
                          onClick={() => { setTrackQuery(email); setActiveMode('track'); handleTrackSubmit(); }}
                          style={{ background: 'none', border: 'none', color: '#b91c1c', textDecoration: 'underline', fontWeight: '700', cursor: 'pointer', fontSize: '0.8rem', padding: 0 }}
                        >
                          → Click here to view your Application Status Stepper
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleLogin}>
                <div className="form-group">
                  <label>{loginRole === 'super_admin' ? 'Super Admin Email' : 'Authorized Partner Email'}</label>
                  <div className="input-wrapper">
                    <Mail className="input-icon" size={18} />
                    <input
                      type="email"
                      placeholder={loginRole === 'super_admin' ? "admin@tiffinzy.com" : "surat.admin@tiffinzy.com"}
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Password / Access PIN</label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" size={18} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={isLoggingIn} style={{ width: '100%', height: '42px', marginTop: '6px' }}>
                  {isLoggingIn 
                    ? 'Authenticating...' 
                    : (loginRole === 'super_admin' ? 'Access Super Admin Console' : 'Launch City Partner Portal')}
                </button>
              </form>

              {/* Quick Demo Credentials Assistant */}
              <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px dashed var(--border-color)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <UserCheck size={14} /> Quick Demo Logins (Click to Autofill):
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => fillCredentials('super_admin', 'admin@tiffinzy.com', 'admin123')}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', cursor: 'pointer', fontSize: '0.78rem' }}
                  >
                    <span style={{ fontWeight: '700', color: '#0284c7' }}>👑 Master Super Admin (Full Platform)</span>
                    <ArrowRight size={13} color="#94a3b8" />
                  </button>

                  <button
                    type="button"
                    onClick={() => fillCredentials('city_partner', 'surat.admin@tiffinzy.com', 'password123')}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '6px', cursor: 'pointer', fontSize: '0.78rem' }}
                  >
                    <span style={{ fontWeight: '700', color: '#ea580c' }}>📍 Surat Authorized Partner (Live Portal)</span>
                    <ArrowRight size={13} color="#ea580c" />
                  </button>

                  <button
                    type="button"
                    onClick={() => fillCredentials('city_partner', 'vadodara.applicant@tiffinzy.com', 'password123')}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '6px', cursor: 'pointer', fontSize: '0.78rem' }}
                  >
                    <span style={{ fontWeight: '700', color: '#db2777' }}>⏳ Vadodara Applicant (Final Round - Test Guard)</span>
                    <ArrowRight size={13} color="#db2777" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* MODE 2: TAKE RESPONSIBILITY REGISTRATION FORM */}
          {activeMode === 'apply' && (
            <>
              {applicationSuccess ? (
                <div style={{ textAlign: 'center', padding: '10px 0' }}>
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: '#dcfce7',
                    color: '#16a34a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px'
                  }}>
                    <CheckCircle2 size={36} />
                  </div>
                  <h2 style={{ color: 'var(--text-main)', marginBottom: '8px' }}>Application Submitted!</h2>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                    Your City Responsibility Application for <strong>{applicationSuccess.city}</strong> has been registered.
                  </p>

                  <div style={{
                    background: 'var(--bg-card-alt, #f8fafc)',
                    border: '1px solid var(--border-color)',
                    padding: '14px',
                    borderRadius: '10px',
                    marginBottom: '20px'
                  }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>
                      Your Tracking Application ID:
                    </div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--primary-color)', letterSpacing: '1px', marginTop: '4px' }}>
                      {applicationSuccess.application_id}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#16a34a', fontWeight: '600', marginTop: '6px' }}>
                      ● Status: Round 1 (Under Initial Review)
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        setTrackQuery(applicationSuccess.application_id);
                        setActiveMode('track');
                        setTrackedApplicant(applicationSuccess);
                        setTrackSearched(true);
                      }}
                      style={{ flex: 1 }}
                    >
                      Track Application Live
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setApplicationSuccess(null);
                        setActiveMode('signin');
                      }}
                    >
                      Back to Sign In
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h2>Take City Responsibility</h2>
                  <p style={{ marginBottom: '16px', fontSize: '0.85rem' }}>
                    Apply to represent Tiffinzy as the exclusive authorized administrative partner for your city.
                  </p>

                  {appFormError && (
                    <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.85rem' }}>
                      {appFormError}
                    </div>
                  )}

                  <form onSubmit={handleApplicationSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div className="form-group">
                        <label>Your Full Name *</label>
                        <div className="input-wrapper">
                          <User className="input-icon" size={16} />
                          <input
                            type="text"
                            placeholder="e.g. Yash Patel"
                            value={appName}
                            onChange={e => setAppName(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Email Address *</label>
                        <div className="input-wrapper">
                          <Mail className="input-icon" size={16} />
                          <input
                            type="email"
                            placeholder="partner@gmail.com"
                            value={appEmail}
                            onChange={e => setAppEmail(e.target.value)}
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
                            value={appPhone}
                            onChange={e => setAppPhone(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Target City to Represent *</label>
                        <div className="input-wrapper">
                          <Building2 className="input-icon" size={16} />
                          <select
                            value={appCity}
                            onChange={e => setAppCity(e.target.value)}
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
                            <option value="Surat">📍 Surat (Additional Zone)</option>
                            <option value="Ahmedabad">📍 Ahmedabad (North Zone)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Set Desired Portal Password *</label>
                      <div className="input-wrapper">
                        <Lock className="input-icon" size={16} />
                        <input
                          type="password"
                          placeholder="Secret password for portal when authorized"
                          value={appPassword}
                          onChange={e => setAppPassword(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Operations & Food Logistics Experience</label>
                      <div className="input-wrapper">
                        <Briefcase className="input-icon" size={16} />
                        <input
                          type="text"
                          placeholder="e.g. 5 years managing cloud kitchen & supply chain"
                          value={appExperience}
                          onChange={e => setAppExperience(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Office & Delivery Fleet Capacity</label>
                      <div className="input-wrapper">
                        <Truck className="input-icon" size={16} />
                        <input
                          type="text"
                          placeholder="e.g. Commercial office space, 8 delivery riders"
                          value={appCapacity}
                          onChange={e => setAppCapacity(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Why should Super Admin authorize you for {appCity}?</label>
                      <textarea
                        rows={2}
                        placeholder="State your commitment to manage orders, kitchens, and quality..."
                        value={appMotivation}
                        onChange={e => setAppMotivation(e.target.value)}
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

                    <button type="submit" className="btn-primary" disabled={isSubmittingApp} style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      <Send size={16} />
                      <span>{isSubmittingApp ? 'Submitting Application...' : 'Submit City Responsibility Application'}</span>
                    </button>
                  </form>
                </>
              )}
            </>
          )}

          {/* MODE 3: TRACK APPLICATION STATUS */}
          {activeMode === 'track' && (
            <>
              <h2>Application Status Tracker</h2>
              <p style={{ marginBottom: '16px', fontSize: '0.85rem' }}>
                Enter your registered Email or Application Tracking ID to inspect real-time onboarding progression.
              </p>

              <form onSubmit={handleTrackSubmit} style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                <div className="input-wrapper" style={{ flex: 1 }}>
                  <Search className="input-icon" size={18} />
                  <input
                    type="text"
                    placeholder="e.g. APP-BDQ-1003 or your email"
                    value={trackQuery}
                    onChange={e => setTrackQuery(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary" style={{ padding: '0 16px', height: '42px' }}>
                  Search
                </button>
              </form>

              {trackSearched && !trackedApplicant && (
                <div style={{ textAlign: 'center', padding: '30px 10px', background: '#f8fafc', borderRadius: '10px', border: '1px dashed var(--border-color)' }}>
                  <AlertCircle size={32} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>No Application Found</div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                    Check your email or Application ID spelling.
                  </p>
                </div>
              )}

              {trackedApplicant && (
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700' }}>{trackedApplicant.name}</h3>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Target City: <strong>📍 {trackedApplicant.city}</strong>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', background: '#f1f5f9', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>
                      {trackedApplicant.application_id}
                    </span>
                  </div>

                  {/* 5-Step Visual Stepper */}
                  <div style={{ margin: '20px 0 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
                      {/* Connecting Line */}
                      <div style={{
                        position: 'absolute',
                        top: '12px',
                        left: '10px',
                        right: '10px',
                        height: '3px',
                        background: '#e2e8f0',
                        zIndex: 1
                      }} />

                      {[
                        { step: 1, id: 'under_review', label: 'Review' },
                        { step: 2, id: 'interview', label: 'Interview' },
                        { step: 3, id: 'meeting', label: 'Meeting' },
                        { step: 4, id: 'final_round', label: 'Final' },
                        { step: 5, id: 'authorized', label: 'Authorized' }
                      ].map(s => {
                        const currentStageObj = ONBOARDING_STAGES.find(x => x.id === trackedApplicant.status);
                        const currentStep = currentStageObj ? currentStageObj.step : 1;
                        const isDone = s.step <= currentStep;
                        const isCurrent = s.step === currentStep;

                        return (
                          <div key={s.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2 }}>
                            <div style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: isDone ? (isCurrent ? 'var(--primary-color)' : '#16a34a') : '#ffffff',
                              border: `2px solid ${isDone ? (isCurrent ? 'var(--primary-color)' : '#16a34a') : '#cbd5e1'}`,
                              color: isDone ? '#ffffff' : '#94a3b8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.72rem',
                              fontWeight: '800'
                            }}>
                              {isDone && !isCurrent ? '✓' : s.step}
                            </div>
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: isCurrent ? '800' : '600',
                              color: isCurrent ? 'var(--primary-color)' : 'var(--text-muted)',
                              marginTop: '4px'
                            }}>
                              {s.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Stage Notes & Schedule Info */}
                  <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', fontSize: '0.82rem', marginTop: '12px' }}>
                    <div style={{ fontWeight: '700', color: 'var(--text-main)', marginBottom: '4px' }}>
                      Current Status: <span style={{ color: 'var(--primary-color)' }}>{trackedApplicant.status.toUpperCase().replace('_', ' ')}</span>
                    </div>
                    <div style={{ color: 'var(--text-muted)', lineHeight: '1.4' }}>
                      {trackedApplicant.stage_notes}
                    </div>

                    {trackedApplicant.scheduled_date && (
                      <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px', color: '#1e40af', fontWeight: '600' }}>
                        <Calendar size={14} /> Scheduled: {new Date(trackedApplicant.scheduled_date).toLocaleString()}
                      </div>
                    )}

                    {trackedApplicant.meeting_link && (
                      <div style={{ marginTop: '6px' }}>
                        <a href={trackedApplicant.meeting_link} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Video size={14} /> Join Scheduled Video Conference
                        </a>
                      </div>
                    )}
                  </div>

                  {/* If Authorized, direct Launch Button */}
                  {trackedApplicant.status === 'authorized' && (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        setEmail(trackedApplicant.email);
                        setPassword(trackedApplicant.password);
                        setLoginRole('city_partner');
                        setActiveMode('signin');
                      }}
                      style={{ width: '100%', marginTop: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <Award size={16} />
                      <span>Authorized! Launch Your City Dashboard</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
}
