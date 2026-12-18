import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';
import { API_BASE } from '../services/api';

export default function SuperAdminLogin({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    const identifier = email.trim();
    if (!identifier || !password) {
      setAuthError('Please fill in both email/username and password.');
      return;
    }
    setIsLoggingIn(true);
    setAuthError('');

    try {
      const response = await fetch(`${API_BASE}/admin/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: identifier,
          email: identifier,
          password,
        }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem('admin_isLoggedIn', 'true');
        localStorage.setItem('admin_user', JSON.stringify(data.data));
        localStorage.setItem('admin_token', data.access_token);
        onLoginSuccess(data.data, data.access_token);
      } else {
        setAuthError(data.error || 'Invalid Super Admin credentials');
      }
    } catch (err) {
      setAuthError('Connection error: ' + err.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-panel-left" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #6200ee 100%)' }}>
        <img
          src="/swinzy-logo.svg"
          alt="Swinzy Logo"
          style={{ width: 72, height: 72, borderRadius: 18, marginBottom: '20px', boxShadow: '0 12px 28px rgba(0, 0, 0, 0.28)' }}
        />
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.15)', padding: '6px 14px', borderRadius: '20px', marginBottom: '20px', backdropFilter: 'blur(10px)' }}>
          <ShieldCheck size={16} color="#fff" />
          <span style={{ fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.5px' }}>MASTER SUPER ADMIN PORTAL</span>
        </div>
        <h1>SWINZY HQ</h1>
        <p style={{ fontSize: '1.1rem', lineHeight: '1.6', opacity: 0.95, maxWidth: '460px' }}>
          Global Headquarters Platform. Manage all platform operations, review City Admin requests, delegate city jurisdictions, and analyze statewide network performance.
        </p>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card" style={{ maxWidth: '440px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span className="badge-primary">Master Console</span>
          </div>
          <h2>Super Admin Login</h2>
          <p style={{ marginBottom: '20px' }}>
            Enter your master administrative credentials to access headquarters controls
          </p>

          {authError && (
            <div style={{
              backgroundColor: '#fee2e2',
              color: '#b91c1c',
              border: '1px solid #fca5a5',
              padding: '12px 14px',
              borderRadius: '10px',
              marginBottom: '16px',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle size={18} />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Master Admin Email or Username</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={18} />
                <input
                  type="text"
                  placeholder="admin@tiffinzy.com or super_admin"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Master Password</label>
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

            <button type="submit" className="btn-primary" disabled={isLoggingIn} style={{ width: '100%', height: '44px', marginTop: '6px' }}>
              {isLoggingIn ? 'Authenticating...' : 'Sign In to Super Admin'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
