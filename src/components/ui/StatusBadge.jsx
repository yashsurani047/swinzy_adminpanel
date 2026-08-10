import React from 'react';

export default function StatusBadge({ status, text }) {
  const normalizedStatus = (status || '').toLowerCase().trim();
  
  let type = 'pending';
  if (['approved', 'completed', 'delivered', 'active', 'true', 'settled'].includes(normalizedStatus)) {
    type = 'approved';
  } else if (['rejected', 'cancelled', 'inactive', 'false', 'failed'].includes(normalizedStatus)) {
    type = 'rejected';
  }

  const displayText = text || (status ? status.toUpperCase() : 'N/A');

  return (
    <span className={`status-badge ${type}`}>
      {displayText}
    </span>
  );
}
