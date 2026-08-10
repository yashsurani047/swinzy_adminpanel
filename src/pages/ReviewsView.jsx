import React from 'react';
import { Star } from 'lucide-react';

export default function ReviewsView() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh', gap: '16px' }}>
      <Star size={64} color="var(--text-muted)" style={{ opacity: 0.5 }} />
      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '700' }}>Reviews Screen is under development</h3>
      <p style={{ color: 'var(--text-muted)' }}>Moderation logs and user feedback metrics will appear here.</p>
    </div>
  );
}
