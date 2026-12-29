import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bug,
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
  open: { label: 'Needs Help', bg: 'rgba(239,68,68,0.12)', color: '#dc2626' },
  in_progress: { label: 'In Progress', bg: 'rgba(245,158,11,0.14)', color: '#b45309' },
  contacted: { label: 'Contacted', bg: 'rgba(59,130,246,0.12)', color: '#2563eb' },
  resolved: { label: 'Resolved', bg: 'rgba(16,185,129,0.12)', color: '#059669' },
  closed: { label: 'Closed', bg: 'rgba(100,116,139,0.14)', color: '#475569' },
};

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
    record.city,
    record.failure_reason,
    record.comment,
    record.category,
    record.flow,
    record.screen_route,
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

function ConsumerContactBlock({ name, phone, email, city, copiedPhone, onCopyPhone }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>
        <User size={14} color="var(--primary-accent)" />
        <span>{name || 'Consumer'}</span>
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
 * Shared live Help & Support Desk for Super Admin and City Admin portals.
 * Tracks consumers with >=2 payment failures, cart-without-checkout users,
 * stage-by-stage app drop-off chunks, and live BugReport submissions.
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
  const [activeChunkKey, setActiveChunkKey] = useState('payment_failed_2plus');
  const [showSingleFailures, setShowSingleFailures] = useState(false);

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
      const firstNonEmpty = (res.stuck_chunks || []).find((c) => c.count > 0);
      if (firstNonEmpty) {
        setActiveChunkKey((prev) =>
          (res.stuck_chunks || []).some((c) => c.key === prev && c.count > 0)
            ? prev
            : firstNonEmpty.key
        );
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
  const stuckChunks = useMemo(() => data?.stuck_chunks || [], [data]);
  const selectedChunk = useMemo(
    () => stuckChunks.find((c) => c.key === activeChunkKey) || stuckChunks[0] || null,
    [stuckChunks, activeChunkKey]
  );
  const filteredChunkUsers = useMemo(
    () => (selectedChunk?.users || []).filter((u) => matchesSearch(u, q)),
    [selectedChunk, q]
  );
  const bugReports = useMemo(
    () => (data?.bug_reports || []).filter((r) => matchesSearch(r, q)),
    [data, q]
  );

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
    { id: 'all', label: 'All Live Chunks', count: (summary.payment_helpdesk_count || 0) + (summary.cart_no_checkout_count || 0) + (summary.open_bug_reports_count || 0) },
    { id: 'payment', label: '2+ Failed Payments', count: summary.payment_helpdesk_count || 0 },
    { id: 'cart', label: 'Cart (No Checkout)', count: summary.cart_no_checkout_count || 0 },
    { id: 'chunks', label: 'Flow Drop-off Chunks', count: summary.total_stuck_count || 0 },
    { id: 'bugs', label: 'App Bug Reports', count: summary.open_bug_reports_count || 0 },
  ];

  const showPayment = activeSection === 'all' || activeSection === 'payment';
  const showCart = activeSection === 'all' || activeSection === 'cart';
  const showChunks = activeSection === 'all' || activeSection === 'chunks';
  const showBugs = activeSection === 'all' || activeSection === 'bugs';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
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
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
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
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Consumer Help &amp; Support Desk
              </h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                2+ payment retry escalations, cart-without-checkout users, step-by-step drop-off chunks, and live bug reports
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, phone, item..."
              style={{
                padding: '8px 12px 8px 30px',
                borderRadius: 10,
                border: '1px solid var(--border-color)',
                background: 'var(--surface-subtle)',
                color: 'var(--text-main)',
                fontSize: '0.82rem',
                minWidth: 210,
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
            Auto-escalated after 2 failed/cancelled payment attempts ({summary.payment_single_fail_count ?? 0} single fail)
          </div>
        </div>

        <div className="kpi-card-modern" style={{ borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-title">Added to Cart (No Checkout)</span>
            <ShoppingCart size={18} color="#d97706" />
          </div>
          <div className="stat-value" style={{ color: '#b45309' }}>{summary.cart_no_checkout_count ?? 0}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {fmtCurrency(totalAbandonCartValue)} waiting inside unpurchased carts
          </div>
        </div>

        <div className="kpi-card-modern" style={{ borderLeft: '4px solid #6366f1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-title">Consumers Stuck in Flows</span>
            <Layers size={18} color="#6366f1" />
          </div>
          <div className="stat-value">{summary.total_stuck_count ?? 0}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Across all tracked app screens &amp; order chunks
          </div>
        </div>

        <div className="kpi-card-modern" style={{ borderLeft: '4px solid #10b981' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-title">App Bug &amp; Issue Reports</span>
            <Bug size={18} color="#059669" />
          </div>
          <div className="stat-value">{summary.open_bug_reports_count ?? 0}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Open out of {summary.total_bug_reports_count ?? 0} submitted reports{lastSyncedAt ? ` • Synced ${fmtDateTime(lastSyncedAt)}` : ''}
          </div>
        </div>
      </div>

      {/* Section Filter Pills */}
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

      {/* CHUNK 1: Urgent Payment Failures (>=2 Tries) */}
      {showPayment && (
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Payment Failures Requiring Support Call (2+ Attempts)
                </h3>
                <span style={{ background: 'rgba(220,38,38,0.12)', color: '#dc2626', padding: '2px 9px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 800 }}>
                  {paymentHelpdesk.length} Escalated
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Consumers who tried paying 2 or more times without completing an order — with full mobile number, ordering items, and failure reason
              </p>
            </div>
            {singleFailures.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowSingleFailures((v) => !v)}
                style={{ fontSize: '0.76rem', padding: '6px 12px' }}
              >
                {showSingleFailures ? 'Hide' : 'View'} 1st-Try Fails ({singleFailures.length})
              </button>
            )}
          </div>

          {paymentHelpdesk.length === 0 ? (
            <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No consumers have hit 2+ failed payment attempts in this window.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {paymentHelpdesk.map((ticket) => (
                <div
                  key={ticket.ticket_key}
                  style={{
                    border: '1px solid rgba(220,38,38,0.25)',
                    background: 'var(--card-bg)',
                    borderRadius: 14,
                    padding: '16px',
                    display: 'grid',
                    gridTemplateColumns: 'minmax(220px, 1.1fr) minmax(240px, 1.3fr) minmax(200px, 1fr) auto',
                    gap: 16,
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
              ))}
            </div>
          )}

          {showSingleFailures && singleFailures.length > 0 && (
            <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px dashed var(--border-color)' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: 10 }}>
                1st-Try Payment Watchlist (Not yet escalated to 2 tries)
              </div>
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
            </div>
          )}
        </div>
      )}

      {/* CHUNK 2: Added to Cart Without Checkout */}
      {showCart && (
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Added to Cart — Did Not Go to Checkout
                </h3>
                <span style={{ background: 'rgba(245,158,11,0.14)', color: '#b45309', padding: '2px 9px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 800 }}>
                  {cartNoCheckout.length} Consumers
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Consumers holding items in cart or adding dishes without reaching checkout or placing an order
              </p>
            </div>
          </div>

          {cartNoCheckout.length === 0 ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No cart-without-checkout drop-offs in this window.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {cartNoCheckout.map((row) => (
                <div
                  key={row.ticket_key}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 14,
                    padding: '14px 16px',
                    display: 'grid',
                    gridTemplateColumns: 'minmax(220px, 1.1fr) minmax(240px, 1.4fr) minmax(160px, 0.8fr) auto',
                    gap: 16,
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
              ))}
            </div>
          )}
        </div>
      )}

      {/* CHUNK 3: Consumer Flow Drop-off Chunks */}
      {showChunks && (
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Consumer Flow Drop-off Chunks (Where Users Got Stuck)
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Select any chunk to inspect every consumer who stopped at that exact stage before ordering
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10, marginBottom: 16 }}>
            {stuckChunks.map((chunk) => {
              const selected = selectedChunk?.key === chunk.key;
              return (
                <button
                  key={chunk.key}
                  type="button"
                  onClick={() => setActiveChunkKey(chunk.key)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: selected ? '2px solid var(--primary-accent)' : '1px solid var(--border-color)',
                    background: selected ? 'rgba(99,102,241,0.08)' : 'var(--surface-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-main)' }}>{chunk.label}</span>
                    <span style={{ fontSize: '0.95rem', fontWeight: 900, color: chunk.count > 0 ? '#6366f1' : 'var(--text-muted)' }}>
                      {chunk.count}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>{chunk.description}</span>
                </button>
              );
            })}
          </div>

          {selectedChunk && (
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: 10 }}>
                {selectedChunk.label} ({filteredChunkUsers.length} users)
              </div>
              {filteredChunkUsers.length === 0 ? (
                <div style={{ padding: '18px 10px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                  No stuck consumers recorded in this chunk.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 12 }}>
                  {filteredChunkUsers.map((u, idx) => (
                    <div
                      key={`${u.user_id}-${idx}`}
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: 12,
                        padding: 12,
                        background: 'var(--card-bg)',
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
                        <span>{u.screen_name || u.flow || selectedChunk.label}</span>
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
          )}
        </div>
      )}

      {/* CHUNK 4: Bug Reports */}
      {showBugs && (
        <div className="card-section" style={{ marginBottom: 0 }}>
          <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Mobile App Bug &amp; Issue Reports
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Direct screenshots and issue feedback submitted from the Consumer &amp; Partner apps
              </p>
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              {bugReports.length} Reports
            </span>
          </div>

          {bugReports.length === 0 ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No bug reports submitted yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {bugReports.map((bug) => (
                <div
                  key={bug.id}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 14,
                    padding: 14,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(210px, 1fr) minmax(250px, 1.5fr) auto',
                    gap: 16,
                    alignItems: 'start',
                  }}
                >
                  <ConsumerContactBlock
                    name={`${bug.reporter_name} (${bug.reporter_type})`}
                    phone={bug.reporter_phone}
                    email={bug.reporter_email}
                    city={bug.city}
                    copiedPhone={copiedPhone}
                    onCopyPhone={handleCopyPhone}
                  />

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--primary-accent)', background: 'var(--primary-light)', padding: '2px 8px', borderRadius: 6 }}>
                        {bug.category}
                      </span>
                      <StatusPill status={bug.status} />
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {bug.screen_route || '/'} • {fmtDateTime(bug.created_at)}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-main)' }}>{bug.comment}</p>
                    {bug.screenshot_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewImg(bug.screenshot_url)}
                        style={{
                          alignSelf: 'flex-start',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 10px',
                          borderRadius: 8,
                          border: '1px solid var(--border-color)',
                          background: 'var(--surface-subtle)',
                          color: 'var(--text-main)',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <ImageIcon size={13} /> View Screenshot
                      </button>
                    )}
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
              ))}
            </div>
          )}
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
