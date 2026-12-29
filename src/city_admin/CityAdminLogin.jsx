import React from 'react';
import { Building2, ShieldCheck } from 'lucide-react';
import { cityAdminService } from '../services/cityAdminService';
import EmailOtpLoginForm from '../components/auth/EmailOtpLoginForm';

export default function CityAdminLogin({
  onLoginSuccess,
  onGoToRegister: _onGoToRegister
}) {
  const handleSendOtp = async (cleanEmail) => {
    return cityAdminService.sendCityAdminOtp(cleanEmail);
  };

  const handleVerifyOtp = async (cleanEmail, cleanOtp) => {
    const result = await cityAdminService.verifyCityAdminOtp(cleanEmail, cleanOtp);
    if (result.success) {
      const adminData = result.cityAdmin;
      cityAdminService.setCurrentCityAdminSession(adminData);
      onLoginSuccess(adminData);
      return { success: true };
    }
    return { success: false, error: result.error };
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
          Dedicated Administrative Website. City Admins sign in securely with an email verification OTP using the email authorized by the Super Admin Headquarters.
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
            <span>Email Authorized by Super Admin</span>
          </div>
          <p style={{ fontSize: '0.82rem', opacity: 0.9, lineHeight: '1.5', margin: 0 }}>
            City Admins cannot self-register. Your email address and city permissions must be added and approved through the Super Admin Headquarters.
          </p>
        </div>
      </div>

      <div className="auth-panel-right">
        <EmailOtpLoginForm
          badgeText="Authorized City Access"
          badgeStyle={{
            background: 'rgba(234, 88, 12, 0.1)',
            color: '#ea580c',
            fontSize: '0.72rem',
            fontWeight: '800',
            padding: '3px 8px',
            borderRadius: '6px',
            textTransform: 'uppercase',
          }}
          title="City Admin Login"
          subtitle="Enter your Super Admin-authorized email address to receive a verification OTP"
          emailLabel="City Admin Email"
          emailPlaceholder="e.g. cityadmin@swinzy.in"
          sendButtonText="Send Verification OTP"
          verifyButtonText="Verify & Sign In to City Portal"
          accentColor="#ea580c"
          onSendOtp={handleSendOtp}
          onVerifyOtp={handleVerifyOtp}
        />
      </div>
    </div>
  );
}
