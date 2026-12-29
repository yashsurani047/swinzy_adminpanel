import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Headphones,
  Image as ImageIcon,
  Layers,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShoppingCart,
  Smartphone,
  Store,
  TrendingUp,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { fetchHelpDeskData, updateHelpDeskTicket } from '../services/analyticsService';

export const HELP_DESK_RANGES = [
  { value: '1d', label: 'Last 24h' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'all', label: 'All Time' },
];

export const STATUS_STYLES = {
  open: { label: 'Open / Needs Action', bg: 'rgba(239,68,68,0.12)', color: '#dc2626' },
  in_progress: { label: 'In Progress', bg: 'rgba(245,158,11,0.14)', color: '#b45309' },
  contacted: { label: 'Contacted', bg: 'rgba(59,130,246,0.12)', color: '#2563eb' },
  resolved: { label: 'Resolved', bg: 'rgba(16,185,129,0.12)', color: '#059669' },
  closed: { label: 'Closed', bg: 'rgba(100,116,139,0.14)', color: '#475569' },
};

const BUG_CATEGORY_LABELS = {
  bug: 'General App Bugs',
  profile: 'Profile & Account Issues',
  payment: 'Payment & Checkout Issues',
  crash: 'App Crash / Freeze',
  ui: 'UI & Layout Glitches',
  order: 'Orders & Subscriptions',
  orders: 'Orders & Subscriptions',
  location: 'Location & Map Issues',
  menu: 'Menu & Kitchen Items',
  delivery: 'Delivery & Tracking',
  notification: 'Push Notifications',
  other: 'Other Feedback & Requests',
};

const REPORTER_LABELS = {
  consumer: 'Consumer App (Swinzy)',
  partner: 'Partner App (Swinzy Partner)',
  delivery: 'Delivery Partner App',
  vendor: 'Partner App (Swinzy Partner)',
};

export function formatCategoryTitle(raw) {
  const clean = String(raw || 'other').trim();
  const key = clean.toLowerCase();
  if (BUG_CATEGORY_LABELS[key]) return BUG_CATEGORY_LABELS[key];
  return clean.replace(/[_-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatReporterTitle(raw) {
  const key = String(raw || 'consumer').trim().toLowerCase();
  return REPORTER_LABELS[key] || formatCategoryTitle(raw);
}

export function fmtCurrency(val) {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function matchesHelpDeskSearch(record, q) {
  if (!q) return true;
  const hay = [
    record.consumer_name,
    record.consumer_phone,
    record.consumer_email,
    record.reporter_name,
    record.reporter_phone,
    record.reporter_email,
    record.reporter_type,
    record.city,
    record.failure_reason,
    record.comment,
    record.category,
    record.flow,
    record.screen_route,
    record.screen_name,
    record.last_event_label,
    ...(record.reasons || []),
    ...(record.ordering_items || []).map((i) => `${i.item_name} ${i.kitchen_name}`),
    ...(record.cart_items || []).map((i) => `${i.item_name} ${i.kitchen_name}`),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

function groupByTriageStatus(rows = [], statusKey = 'support_status') {
  const active = [];
  const followUp = [];
  const resolved = [];
  rows.forEach((row) => {
    const st = (row[statusKey] || 'open').toLowerCase();
    if (st === 'resolved' || st === 'closed') resolved.push(row);
    else if (st === 'contacted' || st === 'in_progress') followUp.push(row);
    else active.push(row);
  });
  return { active, followUp, resolved };
}

/**
 * Computes categorized sidebar navigation groups from live Help Desk data
 * so both the standalone HelpDeskApp left sidebar and embedded Admin Help Desk
 * rail stay completely synchronized.
 */
export function buildHelpDeskNavGroups(data = null) {
  const summary = data?.summary || {};
  const bugs = data?.bug_reports || [];
  const chunks = data?.stuck_chunks || [];

  const categoryCounts = new Map();
  const appCounts = new Map();
  bugs.forEach((b) => {
    const cat = (b.category || 'other').trim().toLowerCase() || 'other';
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
    const app = (b.reporter_type || 'consumer').trim().toLowerCase() || 'consumer';
    appCounts.set(app, (appCounts.get(app) || 0) + 1);
  });

  const urgentCount =
    (summary.payment_helpdesk_count || 0) +
    (summary.open_bug_reports_count || 0) +
    (summary.cart_no_checkout_count || 0);

  return [
    {
      title: 'Priority Triage',
      items: [
        { id: 'overview', label: 'Urgent Overview', icon: Headphones, badge: urgentCount, highlightBadge: (summary.payment_helpdesk_count || 0) > 0 },
        { id: 'conversion', label: 'Consumer & Funnel %', icon: TrendingUp, badge: data?.conversion_stats ? `${data.conversion_stats.real_consumer_pct ?? 0}%` : '' },
        { id: 'payment_2plus', label: '2+ Failed Payments', icon: CreditCard, badge: summary.payment_helpdesk_count || 0, highlightBadge: (summary.payment_helpdesk_count || 0) > 0 },
        { id: 'payment_single', label: '1st-Try Watchlist', icon: AlertTriangle, badge: summary.payment_single_fail_count || 0 },
        { id: 'cart_no_checkout', label: 'Cart (No Checkout)', icon: ShoppingCart, badge: summary.cart_no_checkout_count || 0 },
      ],
    },
    {
      title: 'Flow Drop-off Chunks',
      items: chunks.map((chunk) => ({
        id: `chunk:${chunk.key}`,
        label: chunk.label,
        icon: Layers,
        badge: chunk.count || 0,
      })),
    },
    {
      title: 'Bug Reports by Category',
      items: [
        { id: 'bugs:all', label: 'All Bug Reports', icon: Bug, badge: bugs.length, highlightBadge: (summary.open_bug_reports_count || 0) > 0 },
        ...Array.from(categoryCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([cat, count]) => ({
            id: `bug_cat:${cat}`,
            label: formatCategoryTitle(cat),
            icon: Bug,
            badge: count,
          })),
      ],
    },
    ...(appCounts.size > 0
      ? [
          {
            title: 'Bug Reports by App',
            items: Array.from(appCounts.entries())
              .sort((a, b) => b[1] - a[1])
              .map(([app, count]) => ({
                id: `bug_app:${app}`,
                label: formatReporterTitle(app),
                icon: Smartphone,
                badge: count,
              })),
          },
        ]
      : []),
  ];
}

function StatusPill({ status }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.open;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: '0.72rem',
        fontWeight: 800,
        background: cfg.bg,
        color: cfg.color,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.label}
    </span>
  );
}

function ConsumerContactBlock({ name, badge, phone, email, city, copiedPhone, onCopyPhone }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <User size={14} color="var(--primary-accent)" />
        <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.91rem' }}>
          {name || 'Consumer'}
        </span>
        {badge && (
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              padding: '2px 7px',
              borderRadius: 999,
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-muted)',
            }}
          >
            {badge}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {phone ? (
          <>
            <a
              href={`tel:${phone}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#2563eb',
                textDecoration: 'none',
                background: 'rgba(59,130,246,0.08)',
                padding: '2px 8px',
                borderRadius: 6,
              }}
            >
              <Phone size={12} /> {phone}
            </a>
            <button
              type="button"
              onClick={() => onCopyPhone(phone)}
              title="Copy mobile number"
              style={{
                border: '1px solid var(--border-color)',
                background: 'var(--surface-subtle)',
                color: 'var(--text-muted)',
                borderRadius: 6,
                padding: '2px 6px',
                fontSize: '0.7rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                cursor: 'pointer',
              }}
            >
              <Copy size={11} />
              {copiedPhone === phone ? 'Copied' : 'Copy'}
            </button>
          </>
        ) : (
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>No mobile on file</span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
        {city && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <MapPin size={11} /> {city}
          </span>
        )}
        {email && <span>{email}</span>}
      </div>
    </div>
  );
}

function OrderingItemsList({ items = [], totalAmount = 0 }) {
  if (!items.length) {
    return (
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
        Item snapshot not attached ({totalAmount > 0 ? fmtCurrency(totalAmount) : 'pending cart'})
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map((item, idx) => (
        <div
          key={`${item.item_id || idx}-${idx}`}
          style={{
            background: 'var(--surface-subtle)',
            border: '1px solid var(--border-color)',
            borderRadius: 10,
            padding: '7px 10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main)' }}>
              {item.item_name || 'Food Item'}
              <span style={{ color: 'var(--primary-accent)', marginLeft: 6 }}>×{item.quantity || 1}</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Store size={11} /> {item.kitchen_name || 'Kitchen Partner'}
              </span>
              {item.meal_type ? <span>• {item.meal_type}</span> : null}
            </div>
          </div>
          {Number(item.price) > 0 && (
            <span style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
              {fmtCurrency(Number(item.price) * Number(item.quantity || 1))}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function TriageControls({ ticketType, ticketKey, bugId, userId, currentStatus, existingNotes, busyKey, onAction }) {
  const [notes, setNotes] = useState(existingNotes || '');
  const [editingNote, setEditingNote] = useState(false);

  useEffect(() => {
    setNotes(existingNotes || '');
  }, [existingNotes]);

  const busy = busyKey === ticketKey;

  const submitStatus = async (nextStatus) => {
    await onAction({
      ticket_type: ticketType,
      ticket_key: ticketKey,
      bug_id: bugId,
      user_id: userId,
      status: nextStatus,
      admin_notes: notes,
    });
    setEditingNote(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 190 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {currentStatus !== 'contacted' && currentStatus !== 'resolved' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => submitStatus('contacted')}
            style={{
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(59,130,246,0.3)',
              background: 'rgba(59,130,246,0.1)',
              color: '#2563eb',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Mark Contacted
          </button>
        )}
        {currentStatus !== 'resolved' ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => submitStatus('resolved')}
            style={{
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(16,185,129,0.3)',
              background: 'rgba(16,185,129,0.1)',
              color: '#059669',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Resolve
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => submitStatus('open')}
            style={{
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid var(--border-color)',
              background: 'var(--surface-subtle)',
              color: 'var(--text-muted)',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Reopen
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditingNote((v) => !v)}
          style={{
            padding: '5px 8px',
            borderRadius: 8,
            border: '1px solid var(--border-color)',
            background: 'transparent',
            color: 'var(--text-muted)',
            fontSize: '0.72rem',
            cursor: 'pointer',
          }}
        >
          {editingNote ? 'Hide Note' : existingNotes ? 'Edit Note' : '+ Note'}
        </button>
      </div>
      {existingNotes && !editingNote && (
        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', background: 'var(--surface-subtle)', padding: '5px 8px', borderRadius: 7 }}>
          Note: {existingNotes}
        </div>
      )}
      {editingNote && (
        <div style={{ display: 'flex', gap: 5 }}>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add support call note..."
            style={{
              flex: 1,
              fontSize: '0.75rem',
              padding: '5px 8px',
              borderRadius: 7,
              border: '1px solid var(--border-color)',
              background: 'var(--card-bg)',
              color: 'var(--text-main)',
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => submitStatus(currentStatus || 'contacted')}
            style={{
              padding: '5px 10px',
              borderRadius: 7,
              border: 'none',
              background: 'var(--primary-accent)',
              color: '#fff',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
}

function HelpDeskSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="kpi-grid-modern" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="kpi-card-modern" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="shimmer-box" style={{ height: 14, width: '58%' }} />
              <div className="shimmer-box" style={{ height: 22, width: 22, borderRadius: 6 }} />
            </div>
            <div className="shimmer-box" style={{ height: 30, width: '42%' }} />
            <div className="shimmer-box" style={{ height: 12, width: '75%' }} />
          </div>
        ))}
      </div>

      <div className="card-section" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="shimmer-box" style={{ height: 20, width: 260 }} />
        <div className="shimmer-box" style={{ height: 18, width: '100%', borderRadius: 999 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="shimmer-box" style={{ height: 74, width: '100%' }} />
          ))}
        </div>
      </div>

      <div className="card-section" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="shimmer-box" style={{ height: 18, width: 220 }} />
        {[1, 2, 3].map((row) => (
          <div
            key={row}
            style={{
              border: '1px solid var(--border-color)',
              borderRadius: 12,
              padding: 14,
              display: 'grid',
              gridTemplateColumns: '1fr 1.3fr 0.9fr',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="shimmer-box" style={{ height: 15, width: '65%' }} />
              <div className="shimmer-box" style={{ height: 13, width: '50%' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="shimmer-box" style={{ height: 14, width: '85%' }} />
              <div className="shimmer-box" style={{ height: 13, width: '55%' }} />
            </div>
            <div className="shimmer-box" style={{ height: 32, width: '75%' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

const STAGE_BAR_COLORS = {
  browsed: '#6366f1',
  cart_add: '#f59e0b',
  checkout_started: '#3b82f6',
  payment_tried: '#ec4899',
  order_placed: '#10b981',
};

function ConversionAnalyticsPanel({ conversion }) {
  if (!conversion) return null;
  const total = conversion.total_registered_consumers || 0;
  const realCount = conversion.real_consumers_count || 0;
  const fakeOrUnconvertedCount = conversion.unconverted_consumers_count || 0;
  const realPct = conversion.real_consumer_pct ?? 0;
  const unconvertedPct = conversion.unconverted_consumer_pct ?? 0;
  const repeatCount = conversion.repeat_consumers_count || 0;
  const repeatPct = conversion.repeat_consumer_pct ?? 0;
  const verifiedPct = conversion.verified_consumer_pct ?? 0;
  const stages = conversion.stages || [];

  return (
    <div className="card-section" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserCheck size={18} color="#10b981" />
            Fake / Unconverted to Real Consumer &amp; Order Conversion %
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Tracks how many registered signups became real ordering consumers and step-by-step checkout percentages
          </p>
        </div>
        <span
          style={{
            background: 'rgba(16,185,129,0.12)',
            color: '#047857',
            padding: '4px 11px',
            borderRadius: 999,
            fontSize: '0.75rem',
            fontWeight: 800,
          }}
        >
          {realPct}% Converted ({realCount} / {total})
        </span>
      </div>

      {/* Real vs Unconverted/Fake Signups Bar */}
      <div
        style={{
          border: '1px solid var(--border-color)',
          borderRadius: 14,
          padding: 14,
          background: 'var(--surface-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.82rem', fontWeight: 700 }}>
          <span style={{ color: '#059669' }}>
            Real Ordering Consumers: {realCount.toLocaleString('en-IN')} ({realPct}%)
          </span>
          <span style={{ color: '#64748b' }}>
            Non-Ordering / Unconverted Signups: {fakeOrUnconvertedCount.toLocaleString('en-IN')} ({unconvertedPct}%)
          </span>
        </div>

        <div style={{ height: 14, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden', display: 'flex' }}>
          <div
            style={{
              width: `${Math.min(100, realPct)}%`,
              background: 'linear-gradient(90deg, #10b981, #059669)',
              transition: 'width 0.6s ease',
            }}
          />
          <div
            style={{
              width: `${Math.min(100, unconvertedPct)}%`,
              background: 'rgba(148, 163, 184, 0.45)',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          <span>
            Verified Profiles: <strong style={{ color: 'var(--text-main)' }}>{verifiedPct}%</strong>
          </span>
          <span>
            Repeat Buyers (2+ Orders): <strong style={{ color: '#6366f1' }}>{repeatCount} ({repeatPct}% of real consumers)</strong>
          </span>
          <span>
            2+ Pay Failures: <strong style={{ color: '#dc2626' }}>{conversion.payment_2plus_fail_pct_of_tries ?? 0}% of payment tries</strong>
          </span>
        </div>
      </div>

      {/* Stage-by-Stage Funnel Percentage Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
        {stages.map((st) => {
          const color = STAGE_BAR_COLORS[st.key] || '#6366f1';
          return (
            <div
              key={st.key}
              style={{
                border: '1px solid var(--border-color)',
                borderRadius: 12,
                padding: 12,
                background: 'var(--card-bg)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                {st.label}
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 900, color }}>
                  {st.pct_of_consumers}%
                </span>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {st.count.toLocaleString('en-IN')} users
                </span>
              </div>
              <div style={{ height: 6, borderRadius: 999, background: 'var(--border-color)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, st.pct_of_consumers)}%`,
                    height: '100%',
                    background: color,
                    borderRadius: 999,
                  }}
                />
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Step conversion: <strong>{st.pct_from_prev}%</strong>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SubGroup({ title, subtitle = '', count = 0, accent = '#6366f1', defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      style={{
        border: '1px solid var(--border-color)',
        borderRadius: 14,
        background: 'var(--surface-subtle)',
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%',
          background: 'transparent',
          border: 'none',
          borderBottom: open ? '1px solid var(--border-color)' : 'none',
          padding: '11px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {open ? <ChevronDown size={15} color={accent} /> : <ChevronRight size={15} color={accent} />}
          <span style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-main)' }}>
            {title}
          </span>
          <span
            style={{
              background: `${accent}18`,
              color: accent,
              borderRadius: 999,
              padding: '2px 8px',
              fontSize: '0.72rem',
              fontWeight: 800,
            }}
          >
            {count}
          </span>
          {subtitle && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              • {subtitle}
            </span>
          )}
        </div>
        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
          {open ? 'Hide' : 'Show'}
        </span>
      </button>

      {open && (
        <div style={{ padding: '12px 14px', background: 'var(--card-bg)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Shared Help & Support workspace.
 * - Can run standalone inside HelpDeskApp (`hideLeftRail=true` because HelpDeskApp renders the full website sidebar on the left),
 * - Or inside SuperAdminApp / CityAdminApp (`hideLeftRail=false`) with an integrated left-side section panel instead of top tabs.
 */
export default function HelpSupportView({
  cityScope = null,
  initialSummary = null,
  onSummaryChange = null,
  onDataLoaded = null,
  selectedNavId = null,
  onSelectNavId = null,
  externalSearchQuery = null,
  dateRange: controlledDateRange = null,
  onDateRangeChange = null,
  selectedCity: controlledCity = null,
  onSelectedCityChange = null,
  hideLeftRail = false,
  hideToolbar = false,
  onOpenStandaloneHelpDesk = null,
}) {
  const [internalDateRange, setInternalDateRange] = useState('7d');
  const [internalCity, setInternalCity] = useState(cityScope || 'all');
  const [internalSearch, setInternalSearch] = useState('');
  const [internalNavId, setInternalNavId] = useState('overview');
  const [bugStatusFilter, setBugStatusFilter] = useState('all'); // all | open | resolved

  const [data, setData] = useState(() => initialSummary || null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [busyTicketKey, setBusyTicketKey] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState('');
  const [previewImg, setPreviewImg] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const dateRange = controlledDateRange ?? internalDateRange;
  const setDateRange = onDateRangeChange ?? setInternalDateRange;
  const selectedCity = controlledCity ?? internalCity;
  const setSelectedCity = onSelectedCityChange ?? setInternalCity;
  const activeNavId = selectedNavId ?? internalNavId;
  const setActiveNavId = onSelectNavId ?? setInternalNavId;
  const effectiveSearch = externalSearchQuery ?? internalSearch;
  const effectiveCity = cityScope || (selectedCity !== 'all' ? selectedCity : null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const res = await fetchHelpDeskData(dateRange, effectiveCity);
    if (res && res.status === 'success') {
      setData(res);
      setLastSyncedAt(new Date());
      if (onSummaryChange && res.summary) onSummaryChange(res.summary);
      if (onDataLoaded) onDataLoaded(res);
    } else {
      setErrorMsg('Could not load Help & Support data from backend. Click Refresh to retry.');
    }
    setLoading(false);
  }, [dateRange, effectiveCity, onSummaryChange, onDataLoaded]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCopyPhone = (phone) => {
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedPhone(phone);
    setTimeout(() => setCopiedPhone(''), 1800);
  };

  const handleTicketAction = async (payload) => {
    const key = payload.ticket_key || `bug:${payload.bug_id}`;
    setBusyTicketKey(key);
    const res = await updateHelpDeskTicket(payload);
    if (res && res.status === 'success') {
      await loadData();
    } else {
      setErrorMsg(res?.message || 'Unable to save ticket update.');
    }
    setBusyTicketKey(null);
  };

  const q = effectiveSearch.trim().toLowerCase();
  const summary = data?.summary || {};
  const navGroups = useMemo(() => buildHelpDeskNavGroups(data), [data]);

  const paymentHelpdesk = useMemo(
    () => (data?.payment_helpdesk || []).filter((r) => matchesHelpDeskSearch(r, q)),
    [data, q]
  );
  const singleFailures = useMemo(
    () => (data?.single_payment_failures || []).filter((r) => matchesHelpDeskSearch(r, q)),
    [data, q]
  );
  const cartNoCheckout = useMemo(
    () => (data?.cart_no_checkout || []).filter((r) => matchesHelpDeskSearch(r, q)),
    [data, q]
  );
  const stuckChunks = useMemo(
    () =>
      (data?.stuck_chunks || []).map((chunk) => ({
        ...chunk,
        filteredUsers: (chunk.users || []).filter((u) => matchesHelpDeskSearch(u, q)),
      })),
    [data, q]
  );

  const bugReports = useMemo(() => {
    return (data?.bug_reports || []).filter((r) => {
      if (!matchesHelpDeskSearch(r, q)) return false;
      const st = (r.status || 'open').toLowerCase();
      if (bugStatusFilter === 'open' && (st === 'resolved' || st === 'closed')) return false;
      if (bugStatusFilter === 'resolved' && st !== 'resolved' && st !== 'closed') return false;
      return true;
    });
  }, [data, q, bugStatusFilter]);

  const cityOptions = useMemo(() => {
    if (cityScope) return [cityScope];
    const set = new Set();
    [...(data?.payment_helpdesk || []), ...(data?.cart_no_checkout || []), ...(data?.bug_reports || [])].forEach((r) => {
      if (r.city) set.add(r.city);
    });
    return Array.from(set).sort();
  }, [cityScope, data]);

  const totalAbandonCartValue = useMemo(
    () => cartNoCheckout.reduce((sum, r) => sum + (Number(r.cart_value) || 0), 0),
    [cartNoCheckout]
  );

  const renderPaymentTicketRow = (ticket) => (
    <div
      key={ticket.ticket_key}
      style={{
        border: '1px solid rgba(220,38,38,0.22)',
        background: 'var(--card-bg)',
        borderRadius: 12,
        padding: 14,
        display: 'grid',
        gridTemplateColumns: 'minmax(200px, 1.1fr) minmax(220px, 1.3fr) minmax(185px, 1fr) auto',
        gap: 14,
        alignItems: 'start',
      }}
    >
      <ConsumerContactBlock
        name={ticket.consumer_name}
        phone={ticket.consumer_phone}
        email={ticket.consumer_email}
        city={ticket.city}
        copiedPhone={copiedPhone}
        onCopyPhone={handleCopyPhone}
      />

      <div>
        <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>
          Ordering Items • {fmtCurrency(ticket.amount)}
        </div>
        <OrderingItemsList items={ticket.ordering_items} totalAmount={ticket.amount} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            style={{
              background: '#dc2626',
              color: '#fff',
              borderRadius: 999,
              padding: '2px 9px',
              fontSize: '0.72rem',
              fontWeight: 800,
            }}
          >
            {ticket.attempt_count} Payment Tries
          </span>
          <StatusPill status={ticket.support_status} />
        </div>
        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b91c1c' }}>
          {ticket.failure_reason}
        </div>
        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Clock size={12} /> {fmtDateTime(ticket.last_attempt_at)} • {ticket.flow}
        </div>
      </div>

      <TriageControls
        ticketType="payment_failed"
        ticketKey={ticket.ticket_key}
        userId={ticket.user_id}
        currentStatus={ticket.support_status}
        existingNotes={ticket.admin_notes}
        busyKey={busyTicketKey}
        onAction={handleTicketAction}
      />
    </div>
  );

  const renderCartRow = (row) => (
    <div
      key={row.ticket_key}
      style={{
        border: '1px solid var(--border-color)',
        borderRadius: 12,
        padding: 14,
        display: 'grid',
        gridTemplateColumns: 'minmax(200px, 1.1fr) minmax(220px, 1.4fr) minmax(150px, 0.8fr) auto',
        gap: 14,
        alignItems: 'start',
        background: 'var(--card-bg)',
      }}
    >
      <ConsumerContactBlock
        name={row.consumer_name}
        phone={row.consumer_phone}
        email={row.consumer_email}
        city={row.city}
        copiedPhone={copiedPhone}
        onCopyPhone={handleCopyPhone}
      />

      <div>
        <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>
          Cart Contents ({row.items_count} qty • {fmtCurrency(row.cart_value)})
        </div>
        <OrderingItemsList items={row.cart_items} totalAmount={row.cart_value} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <StatusPill status={row.support_status} />
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#b45309' }}>
          Last step: {row.last_event || 'cart_add'}
        </div>
        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Clock size={12} /> {fmtDateTime(row.added_at)}
        </div>
      </div>

      <TriageControls
        ticketType="cart_no_checkout"
        ticketKey={row.ticket_key}
        userId={row.user_id}
        currentStatus={row.support_status}
        existingNotes={row.admin_notes}
        busyKey={busyTicketKey}
        onAction={handleTicketAction}
      />
    </div>
  );

  const renderBugRow = (bug) => {
    const devPlatform = bug.device_info?.platform;
    const devOs = bug.device_info?.os_version;
    return (
      <div
        key={bug.id}
        style={{
          border: '1px solid var(--border-color)',
          borderRadius: 12,
          padding: 14,
          display: 'grid',
          gridTemplateColumns: 'minmax(200px, 1fr) minmax(240px, 1.5fr) auto',
          gap: 16,
          alignItems: 'start',
          background: 'var(--card-bg)',
        }}
      >
        <ConsumerContactBlock
          name={bug.reporter_name || 'App User'}
          badge={bug.reporter_type}
          phone={bug.reporter_phone}
          email={bug.reporter_email}
          city={bug.city}
          copiedPhone={copiedPhone}
          onCopyPhone={handleCopyPhone}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 800,
                color: 'var(--primary-accent)',
                background: 'var(--primary-light)',
                padding: '2px 8px',
                borderRadius: 6,
              }}
            >
              {formatCategoryTitle(bug.category)}
            </span>
            <StatusPill status={bug.status} />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Screen: <strong>{bug.screen_route || '/'}</strong> • {fmtDateTime(bug.created_at)}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-main)', lineHeight: 1.45 }}>
            {bug.comment}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {(devPlatform || devOs) && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '0.71rem',
                  color: 'var(--text-muted)',
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border-color)',
                  padding: '2px 8px',
                  borderRadius: 6,
                }}
              >
                <Smartphone size={11} /> {[devPlatform, devOs].filter(Boolean).join(' • ')}
              </span>
            )}
            {bug.screenshot_url && (
              <button
                type="button"
                onClick={() => setPreviewImg(bug.screenshot_url)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 9px',
                  borderRadius: 7,
                  border: '1px solid var(--border-color)',
                  background: 'var(--surface-subtle)',
                  color: 'var(--primary-accent)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <ImageIcon size={12} /> Preview Screenshot
              </button>
            )}
          </div>
        </div>

        <TriageControls
          ticketType="bug_report"
          ticketKey={`bug:${bug.id}`}
          bugId={bug.id}
          currentStatus={bug.status}
          existingNotes={bug.admin_notes}
          busyKey={busyTicketKey}
          onAction={handleTicketAction}
        />
      </div>
    );
  };

  // Determine what to render on the right pane based on activeNavId
  const renderMainPane = () => {
    if (loading) {
      return <HelpDeskSkeleton />;
    }

    const conversionStats = data?.conversion_stats || null;

    if (activeNavId === 'conversion') {
      return <ConversionAnalyticsPanel conversion={conversionStats} />;
    }

    // 1. Overview (Priority summary cards + Conversion % breakdown + Urgent calls + Cart summary)
    if (activeNavId === 'overview') {
      const paymentGroups = groupByTriageStatus(paymentHelpdesk);
      const cartGroups = groupByTriageStatus(cartNoCheckout);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="kpi-grid-modern" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
            <button
              type="button"
              onClick={() => setActiveNavId('payment_2plus')}
              className="kpi-card-modern"
              style={{ borderLeft: '4px solid #dc2626', textAlign: 'left', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="stat-title">2+ Failed Payments</span>
                <CreditCard size={18} color="#dc2626" />
              </div>
              <div className="stat-value" style={{ color: '#dc2626' }}>{summary.payment_helpdesk_count ?? 0}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Click to open urgent calls queue →</div>
            </button>

            <button
              type="button"
              onClick={() => setActiveNavId('cart_no_checkout')}
              className="kpi-card-modern"
              style={{ borderLeft: '4px solid #d97706', textAlign: 'left', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="stat-title">Added to Cart (No Checkout)</span>
                <ShoppingCart size={18} color="#d97706" />
              </div>
              <div className="stat-value" style={{ color: '#b45309' }}>{summary.cart_no_checkout_count ?? 0}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{fmtCurrency(totalAbandonCartValue)} unpurchased value →</div>
            </button>

            <button
              type="button"
              onClick={() => setActiveNavId('conversion')}
              className="kpi-card-modern"
              style={{ borderLeft: '4px solid #10b981', textAlign: 'left', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="stat-title">Real Consumer Conversion</span>
                <TrendingUp size={18} color="#10b981" />
              </div>
              <div className="stat-value" style={{ color: '#059669' }}>{conversionStats?.real_consumer_pct ?? 0}%</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {conversionStats?.real_consumers_count ?? 0} real / {conversionStats?.total_registered_consumers ?? 0} total →
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveNavId('bugs:all')}
              className="kpi-card-modern"
              style={{ borderLeft: '4px solid #6366f1', textAlign: 'left', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="stat-title">App Bug Reports</span>
                <Bug size={18} color="#6366f1" />
              </div>
              <div className="stat-value">{summary.open_bug_reports_count ?? 0}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Open out of {summary.total_bug_reports_count ?? 0} bugs →</div>
            </button>
          </div>

          <ConversionAnalyticsPanel conversion={conversionStats} />

          {/* Urgent 2+ Failed Payments Preview */}
          <div className="card-section" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Urgent Calls • 2+ Payment Failures ({paymentGroups.active.length})
                </h3>
                <p style={{ margin: 0, fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                  Consumers awaiting immediate callback after failing payment multiple times
                </p>
              </div>
              <button type="button" className="btn-secondary" style={{ fontSize: '0.76rem', padding: '6px 11px' }} onClick={() => setActiveNavId('payment_2plus')}>
                Open Section →
              </button>
            </div>
            {paymentGroups.active.length === 0 ? (
              <div style={{ padding: '16px 8px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                No urgent 2+ payment failures right now.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {paymentGroups.active.slice(0, 5).map(renderPaymentTicketRow)}
              </div>
            )}
          </div>

          {/* Cart Without Checkout Preview */}
          <div className="card-section" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Cart Drop-offs • Pending Follow-up ({cartGroups.active.length})
                </h3>
                <p style={{ margin: 0, fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                  Latest consumers who added items to cart without reaching checkout
                </p>
              </div>
              <button type="button" className="btn-secondary" style={{ fontSize: '0.76rem', padding: '6px 11px' }} onClick={() => setActiveNavId('cart_no_checkout')}>
                View All ({cartNoCheckout.length}) →
              </button>
            </div>
            {cartGroups.active.length === 0 ? (
              <div style={{ padding: '16px 8px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                No cart drop-offs pending follow-up.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {cartGroups.active.slice(0, 5).map(renderCartRow)}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 2. 2+ Failed Payments Section
    if (activeNavId === 'payment_2plus') {
      const groups = groupByTriageStatus(paymentHelpdesk);
      return (
        <div className="card-section" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
              2+ Payment Failures — Support Callback Queue ({paymentHelpdesk.length})
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Consumers who tried paying 2 or more times without completing an order, with phone, items, and failure reason
            </p>
          </div>
          {paymentHelpdesk.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No consumers have failed payment 2+ times in this window.
            </div>
          ) : (
            <>
              {groups.active.length > 0 && (
                <SubGroup title="Needs Support Call Now" count={groups.active.length} accent="#dc2626" defaultOpen>
                  {groups.active.map(renderPaymentTicketRow)}
                </SubGroup>
              )}
              {groups.followUp.length > 0 && (
                <SubGroup title="Contacted / In Follow-up" count={groups.followUp.length} accent="#2563eb" defaultOpen>
                  {groups.followUp.map(renderPaymentTicketRow)}
                </SubGroup>
              )}
              {groups.resolved.length > 0 && (
                <SubGroup title="Resolved" count={groups.resolved.length} accent="#059669" defaultOpen={false}>
                  {groups.resolved.map(renderPaymentTicketRow)}
                </SubGroup>
              )}
            </>
          )}
        </div>
      );
    }

    // 3. 1st-Try Payment Watchlist
    if (activeNavId === 'payment_single') {
      return (
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
              1st-Try Payment Watchlist ({singleFailures.length})
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Auto-escalates to Urgent Callback Queue if a 2nd attempt fails
            </p>
          </div>
          {singleFailures.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No 1st-try payment failures recorded.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
              {singleFailures.map((item) => (
                <div
                  key={item.ticket_key}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    padding: 12,
                    background: 'var(--surface-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <ConsumerContactBlock
                    name={item.consumer_name}
                    phone={item.consumer_phone}
                    email={item.consumer_email}
                    city={item.city}
                    copiedPhone={copiedPhone}
                    onCopyPhone={handleCopyPhone}
                  />
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#b45309' }}>
                    {item.failure_reason} • {fmtCurrency(item.amount)}
                  </div>
                  <OrderingItemsList items={item.ordering_items} totalAmount={item.amount} />
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 4. Cart Without Checkout
    if (activeNavId === 'cart_no_checkout') {
      const groups = groupByTriageStatus(cartNoCheckout);
      return (
        <div className="card-section" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Added to Cart — Did Not Go to Checkout ({cartNoCheckout.length})
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Consumers with items sitting in cart or cart_add drop-offs • Total value {fmtCurrency(totalAbandonCartValue)}
              </p>
            </div>
          </div>
          {cartNoCheckout.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No cart drop-offs in this window.
            </div>
          ) : (
            <>
              {groups.active.length > 0 && (
                <SubGroup title="Pending Checkout Follow-up" count={groups.active.length} accent="#d97706" defaultOpen>
                  {groups.active.map(renderCartRow)}
                </SubGroup>
              )}
              {groups.followUp.length > 0 && (
                <SubGroup title="Contacted" count={groups.followUp.length} accent="#2563eb" defaultOpen>
                  {groups.followUp.map(renderCartRow)}
                </SubGroup>
              )}
              {groups.resolved.length > 0 && (
                <SubGroup title="Resolved" count={groups.resolved.length} accent="#059669" defaultOpen={false}>
                  {groups.resolved.map(renderCartRow)}
                </SubGroup>
              )}
            </>
          )}
        </div>
      );
    }

    // 5. Individual Flow Drop-off Chunk Stage (`chunk:<key>`)
    if (activeNavId.startsWith('chunk:')) {
      const targetKey = activeNavId.slice(6);
      const chunk = stuckChunks.find((c) => c.key === targetKey);
      const users = chunk?.filteredUsers || [];
      return (
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
              {chunk?.label || 'Flow Stage'} ({users.length} consumers stuck)
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {chunk?.description || 'Consumers who stopped at this step before completing an order'}
            </p>
          </div>
          {users.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No consumers currently stuck at this stage.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 12 }}>
              {users.map((u, idx) => (
                <div
                  key={`${u.user_id}-${idx}`}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    padding: 12,
                    background: 'var(--surface-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <ConsumerContactBlock
                    name={u.consumer_name}
                    phone={u.consumer_phone}
                    email={u.consumer_email}
                    city={u.city}
                    copiedPhone={copiedPhone}
                    onCopyPhone={handleCopyPhone}
                  />
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span>{u.screen_name || u.flow || chunk?.label}</span>
                    <span>{fmtDateTime(u.last_at || u.last_attempt_at || u.added_at)}</span>
                  </div>
                  <OrderingItemsList
                    items={u.ordering_items || u.cart_items || []}
                    totalAmount={u.amount || u.cart_value || 0}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 6. Bug Reports (`bugs:all`, `bug_cat:<cat>`, `bug_app:<app>`)
    let bugTitle = 'All Mobile App Bug Reports';
    let scopedBugs = bugReports;
    if (activeNavId.startsWith('bug_cat:')) {
      const catKey = activeNavId.slice(8);
      bugTitle = `${formatCategoryTitle(catKey)} Reports`;
      scopedBugs = bugReports.filter((b) => ((b.category || 'other').trim().toLowerCase() || 'other') === catKey);
    } else if (activeNavId.startsWith('bug_app:')) {
      const appKey = activeNavId.slice(8);
      bugTitle = `${formatReporterTitle(appKey)} Bug Reports`;
      scopedBugs = bugReports.filter((b) => (b.reporter_type || 'consumer').trim().toLowerCase() === appKey);
    }

    const bugGroups = groupByTriageStatus(scopedBugs, 'status');

    return (
      <div className="card-section" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
              {bugTitle} ({scopedBugs.length})
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Organized by ticket status with screenshots, device info, and reporter phone
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'open', label: 'Open Only' },
              { id: 'resolved', label: 'Resolved' },
            ].map((stOpt) => (
              <button
                key={stOpt.id}
                type="button"
                onClick={() => setBugStatusFilter(stOpt.id)}
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: bugStatusFilter === stOpt.id ? '1px solid #059669' : '1px solid var(--border-color)',
                  background: bugStatusFilter === stOpt.id ? '#059669' : 'var(--surface-subtle)',
                  color: bugStatusFilter === stOpt.id ? '#fff' : 'var(--text-main)',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {stOpt.label}
              </button>
            ))}
          </div>
        </div>

        {scopedBugs.length === 0 ? (
          <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No bug reports in this section.
          </div>
        ) : (
          <>
            {bugGroups.active.length > 0 && (
              <SubGroup title="Open Bugs Needing Triage" count={bugGroups.active.length} accent="#dc2626" defaultOpen>
                {bugGroups.active.map(renderBugRow)}
              </SubGroup>
            )}
            {bugGroups.followUp.length > 0 && (
              <SubGroup title="In Progress / Contacted" count={bugGroups.followUp.length} accent="#2563eb" defaultOpen>
                {bugGroups.followUp.map(renderBugRow)}
              </SubGroup>
            )}
            {bugGroups.resolved.length > 0 && (
              <SubGroup title="Resolved / Closed Bugs" count={bugGroups.resolved.length} accent="#059669" defaultOpen={bugStatusFilter === 'resolved'}>
                {bugGroups.resolved.map(renderBugRow)}
              </SubGroup>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Optional Embedded Toolbar */}
      {!hideToolbar && (
        <div
          className="card-section"
          style={{
            marginBottom: 0,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #dc2626, #f97316)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Headphones size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Help &amp; Support Desk
              </h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Pick any queue, flow drop-off chunk, or bug category on the left{lastSyncedAt ? ` • Synced ${fmtDateTime(lastSyncedAt)}` : ''}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {externalSearchQuery === null && (
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={internalSearch}
                  onChange={(e) => setInternalSearch(e.target.value)}
                  placeholder="Search name, phone, bug..."
                  style={{
                    padding: '8px 12px 8px 30px',
                    borderRadius: 10,
                    border: '1px solid var(--border-color)',
                    background: 'var(--surface-subtle)',
                    color: 'var(--text-main)',
                    fontSize: '0.82rem',
                    minWidth: 200,
                  }}
                />
              </div>
            )}

            {!cityScope && (
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border-color)',
                  background: 'var(--card-bg)',
                  color: 'var(--text-main)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                <option value="all">All Cities</option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid var(--border-color)',
                background: 'var(--card-bg)',
                color: 'var(--text-main)',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              {HELP_DESK_RANGES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn-secondary"
              onClick={loadData}
              disabled={loading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', fontSize: '0.8rem' }}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>

            {onOpenStandaloneHelpDesk && (
              <button
                type="button"
                onClick={onOpenStandaloneHelpDesk}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 13px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, #5b21b6, #6366f1)',
                  color: '#fff',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <ExternalLink size={14} /> Open Dedicated Help Desk
              </button>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            background: 'var(--danger-bg)',
            border: '1px solid rgba(239,68,68,0.28)',
            color: '#b91c1c',
            borderRadius: 12,
            padding: '12px 16px',
            fontSize: '0.84rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={16} />
          {errorMsg}
        </div>
      )}

      {/* Split Panel when inside Admin Panel; Single Main Pane when inside Standalone HelpDeskApp */}
      {hideLeftRail ? (
        renderMainPane()
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(240px, 265px) minmax(0, 1fr)',
            gap: 18,
            alignItems: 'start',
          }}
        >
          {/* Left Help Desk Sections Sidebar */}
          <aside
            className="card-section"
            style={{
              marginBottom: 0,
              padding: '14px 10px',
              position: 'sticky',
              top: 86,
              maxHeight: 'calc(100vh - 110px)',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {navGroups.map((group) => (
              <div key={group.title} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.7px',
                    color: 'var(--text-muted)',
                    padding: '2px 10px 4px',
                  }}
                >
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeNavId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveNavId(item.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: 'none',
                        background: active ? 'var(--primary-accent)' : 'transparent',
                        color: active ? '#fff' : 'var(--text-main)',
                        fontSize: '0.82rem',
                        fontWeight: active ? 700 : 600,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <Icon size={15} style={{ flexShrink: 0, opacity: active ? 1 : 0.78 }} />
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </span>
                      <span
                        style={{
                          padding: '1px 7px',
                          borderRadius: 999,
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          background: active
                            ? 'rgba(255,255,255,0.22)'
                            : item.highlightBadge
                              ? '#ef4444'
                              : 'var(--surface-subtle)',
                          color: active || item.highlightBadge ? '#fff' : 'var(--text-muted)',
                        }}
                      >
                        {item.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>

          <div style={{ minWidth: 0 }}>{renderMainPane()}</div>
        </div>
      )}

      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.72)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--card-bg)',
              borderRadius: 16,
              padding: 12,
              maxWidth: '90vw',
              maxHeight: '90vh',
              position: 'relative',
            }}
          >
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                border: 'none',
                borderRadius: 999,
                width: 32,
                height: 32,
                background: 'rgba(15,23,42,0.7)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
            <img
              src={previewImg}
              alt="Reported Bug Screenshot"
              style={{ maxWidth: '82vw', maxHeight: '80vh', borderRadius: 10, display: 'block' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
