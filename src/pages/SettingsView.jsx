import React from 'react';
import { Settings } from 'lucide-react';

export default function SettingsView() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh', gap: '16px' }}>
      <Settings size={64} color="var(--text-muted)" style={{ opacity: 0.5 }} />
      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '700' }}>Settings Screen is under development</h3>
      <p style={{ color: 'var(--text-muted)' }}>Configure email templates, rates, and API keys here.</p>
    </div>
  );
}
