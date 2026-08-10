import React from 'react';
import { Check, X, Info } from 'lucide-react';

export default function Toast({ toast }) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';

  return (
    <div
      className={`toast-notification ${toast.type || 'info'}`}
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        backgroundColor: isSuccess ? '#10b981' : isError ? '#ef4444' : '#3b82f6',
        color: '#ffffff',
        padding: '12px 20px',
        borderRadius: '10px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        zIndex: 9999,
        fontSize: '0.9rem',
        fontWeight: '600',
        animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
      }}
    >
      {isSuccess && <Check size={18} />}
      {isError && <X size={18} />}
      {!isSuccess && !isError && <Info size={18} />}
      <span>{toast.message}</span>
    </div>
  );
}
