import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, Building2, ArrowRight, AlertCircle, UserPlus, UserCheck } from 'lucide-react';
import { cityAdminService } from '../services/cityAdminService';

export default function CityAdminLogin({
  onLoginSuccess,
  onGoToRegister
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError('Please fill in both email and password.');
      return;
    }
    setIsLoggingIn(true);
    setAuthError('');

    setTimeout(() => {
      const result = cityAdminService.authenticateCityAdmin(email, password);
      if (result.success) {
        const adminData = result.cityAdmin;
        cityAdminService.setCurrentCityAdminSession(adminData);
        onLoginSuccess(adminData);
      } else {
        setAuthError(result.error);
      }
      setIsLoggingIn(false);
    }, 300);
  };

  return (
    <div className="auth-container">
      <div className="auth-panel-left" style={{ background: 'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.15)', padding: '6px 14px', borderRadius: '20px', marginBottom: '20px', backdropFilter: 'blur(10px)' }}>
          <Building2 size={16} color="#fff" />
          <span style={{ fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.5px' }}>CITY FRANCHISE PORTAL</span>
        </div>
        <h1>TIFFINZY CITY ADMIN</h1>
        <p style={{ fontSize: '1.05rem', lineHeight: '1.6', opacity: 0.95, maxWidth: '460px' }}>
          Dedicated Administrative Website. Once approved by Super Admin, City Admins log in here to manage all local kitchens, deliveries, and subscriptions exclusively for their assigned city.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '28px' }}>
          <button
            type="button"
            onClick={onGoToRegister}
            style={{
              background: '#ffffff',
              color: '#ea580c',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 18px',
              fontSize: '0.85rem',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}
          >
            <UserPlus size={16} />
            <span>Apply to Become a City Admin</span>
          </button>
        </div>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card" style={{ maxWidth: '440px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{
              background: 'rgba(234, 88, 12, 0.1)',
              color: '#ea580c',
              fontSize: '0.72rem',
              fontWeight: '800',
              padding: '3px 8px',
              borderRadius: '6px',
              textTransform: 'uppercase'
            }}>
              City Jurisdiction Login
            </span>
          </div>
          <h2>City Admin Login</h2>
          <p style={{ marginBottom: '20px', fontSize: '0.88rem' }}>
            Enter your approved credentials stored in the City Admin table
          </p>

          {authError && (
            <div style={{
              backgroundColor: '#fee2e2',
              color: '#b91c1c',
              border: '1px solid #fca5a5',
              padding: '12px 14px',
              borderRadius: '10px',
              marginBottom: '16px',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              lineHeight: '1.4'
            }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <span>{authError}</span>
                {authError.includes('Under Review') && (
                  <div style={{ marginTop: '6px', fontSize: '0.78rem', color: '#991b1b' }}>
                    💡 Tip: Super Admin must approve your request before you can log in.
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>City Admin Email</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={18} />
                <input
                  type="email"
                  placeholder="surat.admin@tiffinzy.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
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
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={isLoggingIn} style={{ width: '100%', height: '44px', marginTop: '6px', background: '#ea580c' }}>
              {isLoggingIn ? 'Verifying City Admin Table...' : 'Sign In to City Admin Portal'}
            </button>
          </form>

          {/* Quick Autofill Assistant */}
          <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px dashed var(--border-color)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <UserCheck size={14} /> Quick Demo Logins:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <button
                type="button"
                onClick={() => { setEmail('surat.admin@tiffinzy.com'); setPassword('password123'); setAuthError(''); }}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '6px', cursor: 'pointer', fontSize: '0.78rem' }}
              >
                <span style={{ fontWeight: '700', color: '#ea580c' }}>📍 Surat Admin (Approved • Live Access)</span>
                <ArrowRight size={13} color="#ea580c" />
              </button>

              <button
                type="button"
                onClick={() => { setEmail('ahmedabad.admin@tiffinzy.com'); setPassword('password123'); setAuthError(''); }}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '6px', cursor: 'pointer', fontSize: '0.78rem' }}
              >
                <span style={{ fontWeight: '700', color: '#16a34a' }}>📍 Ahmedabad Admin (Approved • Live Access)</span>
                <ArrowRight size={13} color="#16a34a" />
              </button>

              <button
                type="button"
                onClick={() => { setEmail('vadodara.admin@tiffinzy.com'); setPassword('password123'); setAuthError(''); }}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '6px', cursor: 'pointer', fontSize: '0.78rem' }}
              >
                <span style={{ fontWeight: '700', color: '#d97706' }}>⏳ Vadodara Applicant (Pending Super Admin Approval)</span>
                <ArrowRight size={13} color="#d97706" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
