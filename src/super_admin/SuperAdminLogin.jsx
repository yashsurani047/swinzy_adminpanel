import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { API_BASE } from '../services/api';
import EmailOtpLoginForm from '../components/auth/EmailOtpLoginForm';

export default function SuperAdminLogin({ onLoginSuccess }) {
  const handleSendOtp = async (cleanEmail) => {
    const response = await fetch(`${API_BASE}/admin/send-otp/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        portal: 'super_admin',
      }),
    });
    const data = await response.json();
    if (response.ok && data.success) {
      return { success: true, message: data.message };
    }
    return { success: false, error: data.error || 'Failed to send verification OTP.' };
  };

  const handleVerifyOtp = async (cleanEmail, cleanOtp) => {
    const response = await fetch(`${API_BASE}/admin/verify-otp/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        otp: cleanOtp,
        portal: 'super_admin',
      }),
    });
    const data = await response.json();
    if (response.ok && data.success) {
      localStorage.setItem('admin_isLoggedIn', 'true');
      localStorage.setItem('admin_user', JSON.stringify(data.data));
      localStorage.setItem('admin_token', data.access_token);
      onLoginSuccess(data.data, data.access_token);
      return { success: true };
    }
    return { success: false, error: data.error || 'Invalid Super Admin OTP' };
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
          Global Headquarters Platform. Manage all platform operations, authorize City Admin emails, delegate city jurisdictions, and analyze statewide network performance.
        </p>
      </div>

      <div className="auth-panel-right">
        <EmailOtpLoginForm
          badgeText="Master Console"
          title="Super Admin Login"
          subtitle="Verify your authorized Super Admin email with a one-time verification code"
          emailLabel="Super Admin Email"
          emailPlaceholder="Enter your email address"
          sendButtonText="Send Verification OTP"
          verifyButtonText="Verify & Sign In to Super Admin"
          onSendOtp={handleSendOtp}
          onVerifyOtp={handleVerifyOtp}
        />
      </div>
    </div>
  );
}
