import React, { useState } from 'react';
import { Mail, Lock, Eye } from 'lucide-react';
import { API_BASE } from '../services/api';

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError('Please fill in all fields');
      return;
    }
    setIsLoggingIn(true);
    setAuthError('');
    try {
      const response = await fetch(`${API_BASE}/admin/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem('admin_isLoggedIn', 'true');
        localStorage.setItem('admin_user', JSON.stringify(data.data));
        localStorage.setItem('admin_token', data.access_token);
        onLoginSuccess(data.data, data.access_token);
      } else {
        setAuthError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setAuthError('Connection error to server: ' + err.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-panel-left">
        <h1>TIFFINZY</h1>
        <p>The Premium Homemade Food Delivery Admin Platform. Manage Orders, Kitchens, and Customers in real-time.</p>
      </div>
      <div className="auth-panel-right">
        <div className="auth-card">
          <h2>Welcome Back</h2>
          <p>Enter your system administrator credentials to access dashboard panel</p>
          {authError && (
            <div style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontWeight: '500', fontSize: '0.9rem' }}>
              {authError}
            </div>
          )}
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={20} />
                <input
                  type="email"
                  placeholder="admin@tiffinzy.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={20} />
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
                  <Eye size={18} />
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary" disabled={isLoggingIn}>
              {isLoggingIn ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
