import React, { useState, useEffect } from 'react';
import { Mail, KeyRound, AlertCircle, ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';

/**
 * Shared 2-step Email Verification OTP login form for Super Admin and City Admin portals.
 */
export default function EmailOtpLoginForm({
  badgeText,
  badgeStyle,
  title,
  subtitle,
  emailLabel = 'Email Address',
  emailPlaceholder = 'Enter your email address',
  sendButtonText = 'Send Verification OTP',
  verifyButtonText = 'Verify & Sign In',
  accentColor,
  onSendOtp,
  onVerifyOtp,
}) {
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setInfoMessage('');

    try {
      const result = await onSendOtp(cleanEmail);
      if (result.success) {
        setEmail(cleanEmail);
        setOtp('');
        setStep('otp');
        setResendSeconds(30);
        setInfoMessage(result.message || `Verification OTP sent to ${cleanEmail}`);
      } else {
        setErrorMessage(result.error || 'Failed to send verification OTP.');
      }
    } catch (err) {
      setErrorMessage('Connection error: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setErrorMessage('Please enter the 6-digit verification OTP sent to your email.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const result = await onVerifyOtp(cleanEmail, cleanOtp);
      if (!result.success) {
        setErrorMessage(result.error || 'Invalid or expired verification OTP.');
      }
    } catch (err) {
      setErrorMessage('Connection error: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeEmail = () => {
    setStep('email');
    setOtp('');
    setErrorMessage('');
    setInfoMessage('');
  };

  const buttonStyle = {
    width: '100%',
    height: '44px',
    marginTop: '6px',
    ...(accentColor ? { background: accentColor } : {}),
  };

  return (
    <div className="auth-card" style={{ maxWidth: '440px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <span className="badge-primary" style={badgeStyle}>
          {badgeText}
        </span>
      </div>
      <h2>{title}</h2>
      <p style={{ marginBottom: '20px', fontSize: '0.88rem' }}>{subtitle}</p>

      {errorMessage && (
        <div
          style={{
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
            lineHeight: '1.4',
          }}
        >
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>{errorMessage}</span>
        </div>
      )}

      {infoMessage && step === 'otp' && !errorMessage && (
        <div
          style={{
            backgroundColor: '#ecfdf5',
            color: '#047857',
            border: '1px solid #a7f3d0',
            padding: '11px 14px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontSize: '0.84rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            lineHeight: '1.4',
          }}
        >
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>{infoMessage}</span>
        </div>
      )}

      {step === 'email' ? (
        <form onSubmit={handleRequestOtp}>
          <div className="form-group">
            <label>{emailLabel}</label>
            <div className="input-wrapper">
              <Mail className="input-icon" size={18} />
              <input
                type="email"
                placeholder={emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={isSubmitting} style={buttonStyle}>
            {isSubmitting ? 'Sending OTP...' : sendButtonText}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '10px 12px',
              marginBottom: '16px',
              fontSize: '0.84rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <Mail size={15} color={accentColor || 'var(--primary-color)'} style={{ flexShrink: 0 }} />
              <span style={{ fontWeight: '600', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {email}
              </span>
            </div>
            <button
              type="button"
              onClick={handleChangeEmail}
              disabled={isSubmitting}
              style={{
                background: 'none',
                border: 'none',
                color: accentColor || 'var(--primary-color)',
                fontWeight: '700',
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0,
              }}
            >
              <ArrowLeft size={13} /> Change
            </button>
          </div>

          <div className="form-group">
            <label>6-Digit Verification OTP</label>
            <div className="input-wrapper">
              <KeyRound className="input-icon" size={18} />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                autoComplete="one-time-code"
                autoFocus
                style={{ letterSpacing: '0.28em', fontWeight: '700', fontSize: '1.05rem' }}
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={isSubmitting || otp.length < 6} style={buttonStyle}>
            {isSubmitting ? 'Verifying...' : verifyButtonText}
          </button>

          <div style={{ marginTop: '14px', textAlign: 'center' }}>
            <button
              type="button"
              onClick={handleRequestOtp}
              disabled={isSubmitting || resendSeconds > 0}
              style={{
                background: 'none',
                border: 'none',
                color: resendSeconds > 0 ? '#94a3b8' : (accentColor || 'var(--primary-color)'),
                fontSize: '0.84rem',
                fontWeight: '700',
                cursor: resendSeconds > 0 ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <RefreshCw size={14} />
              {resendSeconds > 0 ? `Resend OTP in ${resendSeconds}s` : 'Resend Verification OTP'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
