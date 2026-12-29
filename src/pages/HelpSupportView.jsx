import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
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
  User,
  X,
} from 'lucide-react';
import { fetchHelpDeskData, updateHelpDeskTicket } from '../services/analyticsService';

const RANGE_OPTIONS = [
  { value: '1d', label: 'Last 24h' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'all', label: 'All Time' },
];

const STATUS_STYLES = {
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

function formatCategoryTitle(raw) {
  const clean = String(raw || 'other').trim();
  const key = clean.toLowerCase();
  if (BUG_CATEGORY_LABELS[key]) return BUG_CATEGORY_LABELS[key];
  return clean.replace(/[_-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatReporterTitle(raw) {
  const key = String(raw || 'consumer').trim().toLowerCase();
  return REPORTER_LABELS[key] || formatCategoryTitle(raw);
}

function fmtCurrency(val) {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function matchesSearch(record, q) {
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

/**
 * Collapsible top-level card section with color accent, icon, badges, and body.
 */
function SectionShell({
  icon: Icon,
  accentColor,
  title,
  subtitle,
  countLabel,
  badges = [],
  isOpen,
  onToggle,
  rightSlot = null,
  children,
}) {
  return (
    <div
      className="card-section"
      style={{
        marginBottom: 0,
        padding: 0,
        overflow: 'hidden',
        borderTop: `3px solid ${accentColor}`,
      }}
    >
      <div
        style={{
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          background: 'var(--card-bg)',
          borderBottom: isOpen ? '1px solid var(--border-color)' : 'none',
        }}
      >
        <button
          type="button"
          onClick={onToggle}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            cursor: 'pointer',
            textAlign: 'left',
            flex: 1,
            minWidth: 240,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              background: `${accentColor}18`,
              color: accentColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon size={19} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                {title}
              </h3>
              <span
                style={{
                  background: `${accentColor}18`,
                  color: accentColor,
                  padding: '2px 9px',
                  borderRadius: 999,
                  fontSize: '0.72rem',
                  fontWeight: 800,
                }}
              >
                {countLabel}
              </span>
              {badges.map((b, i) => (
                <span
                  key={i}
                  style={{
                    background: b.bg || 'var(--surface-subtle)',
                    color: b.color || 'var(--text-muted)',
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: '0.71rem',
                    fontWeight: 700,
                  }}
                >
                  {b.label}
                </span>
              ))}
            </div>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {subtitle}
            </p>
          </div>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {rightSlot}
          <button
            type="button"
            onClick={onToggle}
            style={{
              border: '1px solid var(--border-color)',
              background: 'var(--surface-subtle)',
              color: 'var(--text-main)',
              borderRadius: 9,
              padding: '6px 10px',
              fontSize: '0.76rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              cursor: 'pointer',
            }}
          >
            {isOpen ? (
              <>
                <ChevronDown size={15} /> Collapse
              </>
            ) : (
              <>
                <ChevronRight size={15} /> Expand
              </>
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Reusable collapsible sub-section inside any chunk (e.g. Bug Category, Stage Chunk, Status Group).
 */
function SubGroup({ title, subtitle = '', count = 0, accent = '#6366f1', defaultOpen = true, extraBadge = null, children }) {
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
          {extraBadge}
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
 * Shared live Help & Support Desk for Super Admin and City Admin portals.
 * Organizes every consumer & app support chunk into clear collapsible sections
 * and categorized sub-sections: 2+ failed payments, cart drop-offs,
 * consumer flow drop-off chunks, and categorized mobile bug reports.
 */
export default function HelpSupportView({
  cityScope = null,
  initialSummary = null,
  onSummaryChange = null,
}) {
  const [dateRange, setDateRange] = useState('7d');
  const [selectedCity, setSelectedCity] = useState(cityScope || 'all');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSection, setActiveSection] = useState('all'); // all | payment | cart | chunks | bugs
  const [bugGroupBy, setBugGroupBy] = useState('category'); // category | reporter | status
  const [bugAppFilter, setBugAppFilter] = useState('all'); // all | consumer | partner | delivery
  const [bugStatusFilter, setBugStatusFilter] = useState('all'); // all | open | resolved
  const [openSections, setOpenSections] = useState({
    payment: true,
    cart: true,
    chunks: true,
    bugs: true,
  });

  const [data, setData] = useState(() => initialSummary || null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [busyTicketKey, setBusyTicketKey] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState('');
  const [previewImg, setPreviewImg] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const effectiveCity = cityScope || (selectedCity !== 'all' ? selectedCity : null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const res = await fetchHelpDeskData(dateRange, effectiveCity);
    if (res && res.status === 'success') {
      setData(res);
      setLastSyncedAt(new Date());
      if (onSummaryChange && res.summary) {
        onSummaryChange(res.summary);
      }
    } else {
      setErrorMsg('Could not load Help & Support data from backend. Click Refresh to retry.');
    }
    setLoading(false);
  }, [dateRange, effectiveCity, onSummaryChange]);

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

  const toggleMainSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const q = searchTerm.trim().toLowerCase();
  const summary = data?.summary || {};
  const paymentHelpdesk = useMemo(
    () => (data?.payment_helpdesk || []).filter((r) => matchesSearch(r, q)),
    [data, q]
  );
  const singleFailures = useMemo(
    () => (data?.single_payment_failures || []).filter((r) => matchesSearch(r, q)),
    [data, q]
  );
  const cartNoCheckout = useMemo(
    () => (data?.cart_no_checkout || []).filter((r) => matchesSearch(r, q)),
    [data, q]
  );
  const stuckChunks = useMemo(
    () =>
      (data?.stuck_chunks || []).map((chunk) => {
        const users = (chunk.users || []).filter((u) => matchesSearch(u, q));
        return { ...chunk, filteredUsers: users };
      }),
    [data, q]
  );

  const filteredBugReports = useMemo(() => {
    return (data?.bug_reports || []).filter((r) => {
      if (!matchesSearch(r, q)) return false;
      const appType = (r.reporter_type || 'consumer').toLowerCase();
      if (bugAppFilter !== 'all' && appType !== bugAppFilter) return false;
      const st = (r.status || 'open').toLowerCase();
      if (bugStatusFilter === 'open' && (st === 'resolved' || st === 'closed')) return false;
      if (bugStatusFilter === 'resolved' && st !== 'resolved' && st !== 'closed') return false;
      return true;
    });
  }, [data, q, bugAppFilter, bugStatusFilter]);

  const groupedBugSections = useMemo(() => {
    const groupsMap = new Map();
    filteredBugReports.forEach((bug) => {
      let key;
      let title;
      if (bugGroupBy === 'reporter') {
        key = (bug.reporter_type || 'consumer').toLowerCase();
        title = formatReporterTitle(key);
      } else if (bugGroupBy === 'status') {
        key = (bug.status || 'open').toLowerCase();
        title = (STATUS_STYLES[key] && STATUS_STYLES[key].label) || formatCategoryTitle(key);
      } else {
        key = (bug.category || 'other').trim().toLowerCase() || 'other';
        title = formatCategoryTitle(bug.category || 'other');
      }

      if (!groupsMap.has(key)) {
        groupsMap.set(key, { key, title, items: [], openCount: 0, resolvedCount: 0 });
      }
      const g = groupsMap.get(key);
      g.items.push(bug);
      const st = (bug.status || 'open').toLowerCase();
      if (st === 'resolved' || st === 'closed') g.resolvedCount += 1;
      else g.openCount += 1;
    });

    return Array.from(groupsMap.values()).sort((a, b) => b.openCount - a.openCount || b.items.length - a.items.length);
  }, [filteredBugReports, bugGroupBy]);

  const paymentGroups = useMemo(() => groupByTriageStatus(paymentHelpdesk), [paymentHelpdesk]);
  const cartGroups = useMemo(() => groupByTriageStatus(cartNoCheckout), [cartNoCheckout]);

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

  const sectionTabs = [
    { id: 'all', label: 'All Organized Sections', count: (summary.payment_helpdesk_count || 0) + (summary.cart_no_checkout_count || 0) + (summary.open_bug_reports_count || 0) },
    { id: 'payment', label: '2+ Failed Payments', count: summary.payment_helpdesk_count || 0 },
    { id: 'cart', label: 'Cart (No Checkout)', count: summary.cart_no_checkout_count || 0 },
    { id: 'chunks', label: 'Flow Drop-off Chunks', count: summary.total_stuck_count || 0 },
    { id: 'bugs', label: 'Bug & Issue Sections', count: summary.open_bug_reports_count || 0 },
  ];

  const showPayment = activeSection === 'all' || activeSection === 'payment';
  const showCart = activeSection === 'all' || activeSection === 'cart';
  const showChunks = activeSection === 'all' || activeSection === 'chunks';
  const showBugs = activeSection === 'all' || activeSection === 'bugs';

  const renderPaymentTicketRow = (ticket) => (
    <div
      key={ticket.ticket_key}
      style={{
        border: '1px solid rgba(220,38,38,0.22)',
        background: 'var(--card-bg)',
        borderRadius: 12,
        padding: 14,
        display: 'grid',
        gridTemplateColumns: 'minmax(215px, 1.1fr) minmax(240px, 1.3fr) minmax(195px, 1fr) auto',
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
        gridTemplateColumns: 'minmax(215px, 1.1fr) minmax(240px, 1.4fr) minmax(160px, 0.8fr) auto',
        gap: 14,
        alignItems: 'start',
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
          gridTemplateColumns: 'minmax(210px, 1fr) minmax(250px, 1.5fr) auto',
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header + Toolbar */}
      <div
        className="card-section"
        style={{
          marginBottom: 0,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #dc2626, #f97316)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Headphones size={21} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Consumer Help &amp; Support Desk
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Organized into dedicated sections: 2+ failed payments, cart drop-offs, flow drop-off chunks, and categorized bug reports
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, phone, item, bug..."
              style={{
                padding: '8px 12px 8px 30px',
                borderRadius: 10,
                border: '1px solid var(--border-color)',
                background: 'var(--surface-subtle)',
                color: 'var(--text-main)',
                fontSize: '0.82rem',
                minWidth: 215,
              }}
            />
          </div>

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
            {RANGE_OPTIONS.map((opt) => (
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
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', fontSize: '0.82rem' }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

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

      {/* KPI Summary Grid */}
      <div className="kpi-grid-modern" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="kpi-card-modern" style={{ borderLeft: '4px solid #dc2626' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-title">Payment Help Desk (2+ Tries)</span>
            <CreditCard size={18} color="#dc2626" />
          </div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{summary.payment_helpdesk_count ?? 0}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Escalated on 2+ payment failures ({summary.payment_single_fail_count ?? 0} single try)
          </div>
        </div>

        <div className="kpi-card-modern" style={{ borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-title">Added to Cart (No Checkout)</span>
            <ShoppingCart size={18} color="#d97706" />
          </div>
          <div className="stat-value" style={{ color: '#b45309' }}>{summary.cart_no_checkout_count ?? 0}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {fmtCurrency(totalAbandonCartValue)} waiting in unpurchased carts
          </div>
        </div>

        <div className="kpi-card-modern" style={{ borderLeft: '4px solid #6366f1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-title">Consumers Stuck in Flows</span>
            <Layers size={18} color="#6366f1" />
          </div>
          <div className="stat-value">{summary.total_stuck_count ?? 0}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Organized across every consumer stage chunk
          </div>
        </div>

        <div className="kpi-card-modern" style={{ borderLeft: '4px solid #10b981' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-title">App Bug &amp; Issue Reports</span>
            <Bug size={18} color="#059669" />
          </div>
          <div className="stat-value">{summary.open_bug_reports_count ?? 0}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Open out of {summary.total_bug_reports_count ?? 0} reports{lastSyncedAt ? ` • Synced ${fmtDateTime(lastSyncedAt)}` : ''}
          </div>
        </div>
      </div>

      {/* Section Filter Bar + Expand/Collapse All */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {sectionTabs.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 999,
                  border: active ? '1px solid var(--primary-accent)' : '1px solid var(--border-color)',
                  background: active ? 'var(--primary-accent)' : 'var(--card-bg)',
                  color: active ? '#fff' : 'var(--text-main)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  cursor: 'pointer',
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    padding: '1px 7px',
                    borderRadius: 999,
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    background: active ? 'rgba(255,255,255,0.22)' : 'var(--surface-subtle)',
                    color: active ? '#fff' : 'var(--text-muted)',
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeSection === 'all' && (
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.74rem', padding: '6px 11px' }}
              onClick={() => setOpenSections({ payment: true, cart: true, chunks: true, bugs: true })}
            >
              Expand All Sections
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.74rem', padding: '6px 11px' }}
              onClick={() => setOpenSections({ payment: false, cart: false, chunks: false, bugs: false })}
            >
              Collapse All
            </button>
          </div>
        )}
      </div>

      {/* SECTION 1: Payment Failures (2+ Attempts) */}
      {showPayment && (
        <SectionShell
          icon={CreditCard}
          accentColor="#dc2626"
          title="Section 1 • Payment Failures Help Desk (2+ Attempts)"
          subtitle="Consumers who retried payment 2+ times without an order — mobile number, ordering items & failure reason"
          countLabel={`${paymentHelpdesk.length} Escalated`}
          badges={[
            ...(paymentGroups.active.length ? [{ label: `${paymentGroups.active.length} Needs Call`, bg: 'rgba(220,38,38,0.1)', color: '#dc2626' }] : []),
            ...(singleFailures.length ? [{ label: `${singleFailures.length} 1st-Try Watchlist`, bg: 'rgba(245,158,11,0.12)', color: '#b45309' }] : []),
          ]}
          isOpen={openSections.payment}
          onToggle={() => toggleMainSection('payment')}
        >
          {paymentHelpdesk.length === 0 && singleFailures.length === 0 ? (
            <div style={{ padding: '20px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No failed payment attempts recorded in this date range.
            </div>
          ) : (
            <>
              {paymentGroups.active.length > 0 && (
                <SubGroup
                  title="Needs Support Call Now"
                  subtitle="2+ failed or cancelled attempts awaiting outreach"
                  count={paymentGroups.active.length}
                  accent="#dc2626"
                  defaultOpen
                >
                  {paymentGroups.active.map(renderPaymentTicketRow)}
                </SubGroup>
              )}

              {paymentGroups.followUp.length > 0 && (
                <SubGroup
                  title="Contacted / In Follow-up"
                  subtitle="Support team already reached out"
                  count={paymentGroups.followUp.length}
                  accent="#2563eb"
                  defaultOpen
                >
                  {paymentGroups.followUp.map(renderPaymentTicketRow)}
                </SubGroup>
              )}

              {paymentGroups.resolved.length > 0 && (
                <SubGroup
                  title="Resolved Payment Tickets"
                  count={paymentGroups.resolved.length}
                  accent="#059669"
                  defaultOpen={false}
                >
                  {paymentGroups.resolved.map(renderPaymentTicketRow)}
                </SubGroup>
              )}

              {singleFailures.length > 0 && (
                <SubGroup
                  title="1st-Try Payment Failures (Watchlist)"
                  subtitle="Will auto-escalate to Urgent Support if consumer fails a 2nd attempt"
                  count={singleFailures.length}
                  accent="#d97706"
                  defaultOpen={false}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 10 }}>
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
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#b45309' }}>
                          1st Try: {item.failure_reason} • {fmtCurrency(item.amount)}
                        </div>
                        <OrderingItemsList items={item.ordering_items} totalAmount={item.amount} />
                      </div>
                    ))}
                  </div>
                </SubGroup>
              )}
            </>
          )}
        </SectionShell>
      )}

      {/* SECTION 2: Added to Cart Without Checkout */}
      {showCart && (
        <SectionShell
          icon={ShoppingCart}
          accentColor="#d97706"
          title="Section 2 • Added to Cart (Did Not Go to Checkout)"
          subtitle="Consumers who added tiffins or meals to cart without reaching checkout or placing an order"
          countLabel={`${cartNoCheckout.length} Consumers`}
          badges={[
            { label: `${fmtCurrency(totalAbandonCartValue)} Cart Value`, bg: 'rgba(245,158,11,0.12)', color: '#b45309' },
          ]}
          isOpen={openSections.cart}
          onToggle={() => toggleMainSection('cart')}
        >
          {cartNoCheckout.length === 0 ? (
            <div style={{ padding: '20px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No cart-without-checkout drop-offs in this window.
            </div>
          ) : (
            <>
              {cartGroups.active.length > 0 && (
                <SubGroup
                  title="Waiting in Cart — Needs Nudge / Follow-up"
                  subtitle="Consumers who have not been contacted yet"
                  count={cartGroups.active.length}
                  accent="#d97706"
                  defaultOpen
                >
                  {cartGroups.active.map(renderCartRow)}
                </SubGroup>
              )}

              {cartGroups.followUp.length > 0 && (
                <SubGroup
                  title="Contacted Cart Consumers"
                  count={cartGroups.followUp.length}
                  accent="#2563eb"
                  defaultOpen={false}
                >
                  {cartGroups.followUp.map(renderCartRow)}
                </SubGroup>
              )}

              {cartGroups.resolved.length > 0 && (
                <SubGroup
                  title="Resolved Cart Drop-offs"
                  count={cartGroups.resolved.length}
                  accent="#059669"
                  defaultOpen={false}
                >
                  {cartGroups.resolved.map(renderCartRow)}
                </SubGroup>
              )}
            </>
          )}
        </SectionShell>
      )}

      {/* SECTION 3: Every Consumer Flow Drop-off Chunk */}
      {showChunks && (
        <SectionShell
          icon={Layers}
          accentColor="#6366f1"
          title="Section 3 • Consumer Flow Drop-off Chunks (Every Stage)"
          subtitle="Every consumer step from Browsing to Checkout organized into stage sub-sections"
          countLabel={`${summary.total_stuck_count ?? 0} Consumers Stuck`}
          isOpen={openSections.chunks}
          onToggle={() => toggleMainSection('chunks')}
        >
          {stuckChunks.map((chunk) => (
            <SubGroup
              key={chunk.key}
              title={chunk.label}
              subtitle={chunk.description}
              count={chunk.filteredUsers.length}
              accent="#6366f1"
              defaultOpen={chunk.filteredUsers.length > 0}
            >
              {chunk.filteredUsers.length === 0 ? (
                <div style={{ padding: '12px 8px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                  No consumers stuck at this stage.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 10 }}>
                  {chunk.filteredUsers.map((u, idx) => (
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
                        <span>{u.screen_name || u.flow || chunk.label}</span>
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
            </SubGroup>
          ))}
        </SectionShell>
      )}

      {/* SECTION 4: Organized Mobile App Bug & Issue Reports */}
      {showBugs && (
        <SectionShell
          icon={Bug}
          accentColor="#059669"
          title="Section 4 • App Bug & Issue Reports (Organized Sections)"
          subtitle="Grouped into clean collapsible sections by Category, App Source, or Status"
          countLabel={`${filteredBugReports.length} Reports`}
          badges={[
            { label: `${summary.open_bug_reports_count ?? 0} Open`, bg: 'rgba(239,68,68,0.1)', color: '#dc2626' },
            { label: `${groupedBugSections.length} Sections`, bg: 'rgba(16,185,129,0.12)', color: '#059669' },
          ]}
          isOpen={openSections.bugs}
          onToggle={() => toggleMainSection('bugs')}
          rightSlot={
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>Group by:</span>
              {[
                { id: 'category', label: 'Category' },
                { id: 'reporter', label: 'App Source' },
                { id: 'status', label: 'Status' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBugGroupBy(opt.id)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    border: bugGroupBy === opt.id ? '1px solid #059669' : '1px solid var(--border-color)',
                    background: bugGroupBy === opt.id ? '#059669' : 'var(--surface-subtle)',
                    color: bugGroupBy === opt.id ? '#fff' : 'var(--text-main)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          }
        >
          {/* Bug Sub-Filter Toolbar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              padding: '10px 12px',
              borderRadius: 10,
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>App:</span>
              {[
                { id: 'all', label: 'All Apps' },
                { id: 'consumer', label: 'Consumer' },
                { id: 'partner', label: 'Partner' },
                { id: 'delivery', label: 'Delivery' },
              ].map((appOpt) => (
                <button
                  key={appOpt.id}
                  type="button"
                  onClick={() => setBugAppFilter(appOpt.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: bugAppFilter === appOpt.id ? '1px solid var(--primary-accent)' : '1px solid var(--border-color)',
                    background: bugAppFilter === appOpt.id ? 'var(--primary-accent)' : 'var(--card-bg)',
                    color: bugAppFilter === appOpt.id ? '#fff' : 'var(--text-main)',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {appOpt.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>Ticket State:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'open', label: 'Open / Active' },
                { id: 'resolved', label: 'Resolved' },
              ].map((stOpt) => (
                <button
                  key={stOpt.id}
                  type="button"
                  onClick={() => setBugStatusFilter(stOpt.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: bugStatusFilter === stOpt.id ? '1px solid var(--primary-accent)' : '1px solid var(--border-color)',
                    background: bugStatusFilter === stOpt.id ? 'var(--primary-accent)' : 'var(--card-bg)',
                    color: bugStatusFilter === stOpt.id ? '#fff' : 'var(--text-main)',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {stOpt.label}
                </button>
              ))}
            </div>
          </div>

          {groupedBugSections.length === 0 ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No bug reports match the selected filters.
            </div>
          ) : (
            groupedBugSections.map((group) => (
              <SubGroup
                key={group.key}
                title={group.title}
                subtitle={`${group.openCount} open • ${group.resolvedCount} resolved`}
                count={group.items.length}
                accent="#059669"
                defaultOpen
                extraBadge={
                  group.openCount > 0 ? (
                    <span
                      style={{
                        background: 'rgba(239,68,68,0.1)',
                        color: '#dc2626',
                        padding: '2px 7px',
                        borderRadius: 999,
                        fontSize: '0.7rem',
                        fontWeight: 800,
                      }}
                    >
                      {group.openCount} Open
                    </span>
                  ) : null
                }
              >
                {group.items.map(renderBugRow)}
              </SubGroup>
            ))
          )}
        </SectionShell>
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
