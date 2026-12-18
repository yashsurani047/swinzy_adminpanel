import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, Building2, AlertCircle, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { cityAdminService } from '../services/cityAdminService';

export default function CityAdminLogin({
  onLoginSuccess,
  onGoToRegister: _onGoToRegister
}) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!identifier || !password) {
      setAuthError('Please enter your City Admin username or email, and password.');
      return;
    }
    setIsLoggingIn(true);
    setAuthError('');

    try {
      const result = await cityAdminService.authenticateCityAdmin(identifier, password);
      if (result.success) {
        const adminData = result.cityAdmin;
        cityAdminService.setCurrentCityAdminSession(adminData);
        onLoginSuccess(adminData);
      } else {
        setAuthError(result.error);
      }
    } catch (_err) {
      setAuthError('An unexpected error occurred during login. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-panel-left" style={{ background: 'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)' }}>
        <img
          src="/swinzy-logo.svg"
          alt="Swinzy Logo"
          style={{ width: 72, height: 72, borderRadius: 18, marginBottom: '20px', boxShadow: '0 12px 28px rgba(0, 0, 0, 0.25)' }}
        />
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.15)', padding: '6px 14px', borderRadius: '20px', marginBottom: '20px', backdropFilter: 'blur(10px)' }}>
          <Building2 size={16} color="#fff" />
          <span style={{ fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.5px' }}>CITY FRANCHISE PORTAL</span>
        </div>
        <h1>SWINZY CITY ADMIN</h1>
        <p style={{ fontSize: '1.05rem', lineHeight: '1.6', opacity: 0.95, maxWidth: '460px' }}>
          Dedicated Administrative Website. City Admins log in here using credentials assigned exclusively by the Super Admin to oversee operations, kitchens, and deliveries strictly within their designated city.
        </p>

        <div style={{
          marginTop: '32px',
          background: 'rgba(255, 255, 255, 0.12)',
          backdropFilter: 'blur(12px)',
          borderRadius: '12px',
          padding: '16px 20px',
          maxWidth: '440px',
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', fontSize: '0.9rem', marginBottom: '6px' }}>
            <ShieldCheck size={18} />
            <span>Assigned by Super Admin</span>
          </div>
          <p style={{ fontSize: '0.82rem', opacity: 0.9, lineHeight: '1.5', margin: 0 }}>
            City Admins cannot self-register. City jurisdiction, username, and password credentials must be assigned and authorized through the Super Admin Headquarters.
          </p>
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
              Authorized City Access
            </span>
          </div>
          <h2>City Admin Login</h2>
          <p style={{ marginBottom: '20px', fontSize: '0.88rem' }}>
            Enter your city username or email and assigned password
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
              </div>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>City Admin Username or Email</label>
              <div className="input-wrapper">
                <User className="input-icon" size={18} />
                <input
                  type="text"
                  placeholder="e.g. rajkot_admin, surat_admin"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  autoComplete="username"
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
                  autoComplete="current-password"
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
              {isLoggingIn ? 'Authenticating...' : 'Sign In to City Portal'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
