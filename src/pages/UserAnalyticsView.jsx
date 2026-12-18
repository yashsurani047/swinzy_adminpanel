import React, { useState, useMemo, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, FunnelChart, Funnel, LabelList, Cell
} from 'recharts';
import {
  TrendingDown, Users, ShoppingCart, CreditCard, AlertTriangle,
  RefreshCw, Clock, Activity, ArrowRight, ChevronDown, ChevronUp,
  MousePointerClick, Package
} from 'lucide-react';
import { FUNNEL_STAGES, getMockFunnelData, fetchFunnelData } from '../services/analyticsService';

// ─── helpers ──────────────────────────────────────────────
function fmtTime(isoStr) {
  if (!isoStr) return '—';
  return new Date(isoStr).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  });
}
function fmtDuration(secs) {
  if (!secs) return '—';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function pct(a, b) {
  if (!b) return '0';
  return ((a / b) * 100).toFixed(1);
}
function dropPct(current, previous) {
  if (!previous) return null;
  return (((previous - current) / previous) * 100).toFixed(1);
}

const STAGE_LABEL_MAP = {
  item_viewed:            'Browsed Items',
  cart_add:               'Added to Cart',
  checkout_started:       'Started Checkout',
  address_selected:       'Selected Address',
  payment_method_chosen:  'Chose Payment',
  order_placed:           'Order Placed',
};

// ─── mini KPI card ────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, color, iconBg }) {
  return (
    <div style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: '14px',
      padding: '18px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
      boxShadow: 'var(--card-shadow)',
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: '12px',
        background: iconBg || 'rgba(99,102,241,0.12)',
        color: color || '#6366f1',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={22} />
      </div>
      <div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.2 }}>{value}</div>
        {sub && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────
export default function UserAnalyticsView({ onRefresh }) {
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [dateRange, setDateRange] = useState('7d');
  const [expandedUser, setExpandedUser] = useState(null);
  const [useMock, setUseMock]   = useState(false);

  const load = async (range = dateRange) => {
    setLoading(true);
    const live = await fetchFunnelData(range);
    if (live) {
      setData(live);
      setUseMock(false);
    } else {
      setData(getMockFunnelData());
      setUseMock(true);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [dateRange]);

  const funnelRows = useMemo(() => {
    if (!data?.funnel) return [];
    return FUNNEL_STAGES.map((stage, i) => {
      const count = data.funnel[stage.key] || 0;
      const prevCount = i > 0 ? (data.funnel[FUNNEL_STAGES[i - 1].key] || 0) : count;
      const drop = i > 0 ? dropPct(count, prevCount) : null;
      const convFromTop = pct(count, data.funnel[FUNNEL_STAGES[0].key] || 1);
      return { ...stage, count, drop, convFromTop };
    });
  }, [data]);

  const topCount = funnelRows[0]?.count || 1;

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 16 }}>
        <RefreshCw className="spinner" size={40} color="var(--primary-color)" />
        <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Loading analytics...</p>
      </div>
    );
  }

  const funnelChartData = funnelRows.map(r => ({ name: r.label, users: r.count, fill: r.color }));
  const dailyData = data?.daily_events || [];

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header">
        <div className="page-title">
          <h2>User Behaviour & Funnel Analytics</h2>
          <p>Track where users drop off — from browsing to order placed. Identify stuck points in the order flow.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Date range selector */}
          <div className="filter-group" style={{ marginBottom: 0, minWidth: 140 }}>
            <select value={dateRange} onChange={e => setDateRange(e.target.value)}>
              <option value="1d">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="all">All Time</option>
            </select>
          </div>
          <button className="btn-refresh" onClick={() => load()}>
            <RefreshCw size={16} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── Mock data banner ── */}
      {useMock && (
        <div style={{
          background: 'linear-gradient(90deg,rgba(245,158,11,0.15),rgba(245,158,11,0.05))',
          border: '1px solid #fbbf24',
          borderRadius: 12, padding: '10px 16px',
          display: 'flex', alignItems: 'center', gap: 10,
          marginBottom: 24, fontSize: '0.85rem', color: '#92400e', fontWeight: 600
        }}>
          <AlertTriangle size={16} color="#f59e0b" />
          Showing demo/mock data. Connect your backend at <code style={{ background: 'rgba(245,158,11,0.2)', padding: '2px 6px', borderRadius: 4 }}>GET /api/events/funnel/</code> to see live data.
        </div>
      )}

      {/* ── KPI cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        <KpiCard icon={Users}        label="Total Events"       value={(data?.total_events || 0).toLocaleString('en-IN')} sub="across all sessions" color="#6366f1" iconBg="rgba(99,102,241,0.12)" />
        <KpiCard icon={ShoppingCart} label="Cart Abandonments"  value={(data?.cart_abandoned_count || 0).toLocaleString('en-IN')} sub="added cart, no order" color="#f59e0b" iconBg="rgba(245,158,11,0.12)" />
        <KpiCard icon={CreditCard}   label="Payment Failures"   value={(data?.payment_fail_count || 0).toLocaleString('en-IN')} sub="failed at payment step" color="#ef4444" iconBg="rgba(239,68,68,0.10)" />
        <KpiCard icon={Clock}        label="Avg Session Length"  value={fmtDuration(data?.avg_session_duration_sec)} sub="per user session" color="#10b981" iconBg="rgba(16,185,129,0.10)" />
        <KpiCard icon={MousePointerClick} label="Overall Conversion" value={`${pct(data?.funnel?.order_placed || 0, data?.funnel?.item_viewed || 1)}%`} sub="browse → order" color="#8b5cf6" iconBg="rgba(139,92,246,0.10)" />
      </div>

      {/* ── Two-column: Funnel bars + Drop-off table ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 28 }}>

        {/* Funnel bar chart */}
        <div className="card-section">
          <div className="section-title" style={{ marginBottom: 20 }}>
            <span>Order Conversion Funnel</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'var(--bg)', padding: '3px 10px', borderRadius: 20, border: '1px solid var(--border-color)' }}>
              {dateRange === '1d' ? 'Today' : dateRange === '7d' ? 'Last 7 Days' : dateRange === '30d' ? 'Last 30 Days' : 'All Time'}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={funnelChartData} layout="vertical" margin={{ left: 10, right: 30, top: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-color)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip
                contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 10, fontSize: 12 }}
                formatter={(value, name) => [value.toLocaleString('en-IN'), 'Users']}
              />
              <Bar dataKey="users" radius={[0, 6, 6, 0]}>
                {funnelChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
                <LabelList dataKey="users" position="right" style={{ fontSize: 11, fill: 'var(--text-muted)', fontWeight: 600 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Drop-off stage table */}
        <div className="card-section" style={{ padding: 0 }}>
          <div style={{ padding: '20px 20px 12px' }}>
            <div className="section-title">
              <span>Stage-by-Stage Drop-off</span>
            </div>
          </div>
          <div style={{ padding: '0 4px' }}>
            {funnelRows.map((stage, i) => {
              const barWidth = pct(stage.count, topCount);
              return (
                <div key={stage.key} style={{
                  padding: '14px 20px',
                  borderBottom: i < funnelRows.length - 1 ? '1px solid var(--border-color)' : 'none',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: '1.1rem' }}>{stage.icon}</span>
                      <div>
                        <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)' }}>{stage.label}</span>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{stage.count.toLocaleString('en-IN')} users • {stage.convFromTop}% of top</div>
                      </div>
                    </div>
                    {stage.drop !== null && (
                      <div style={{
                        background: parseFloat(stage.drop) > 30 ? 'rgba(239,68,68,0.1)' : parseFloat(stage.drop) > 15 ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)',
                        color: parseFloat(stage.drop) > 30 ? '#ef4444' : parseFloat(stage.drop) > 15 ? '#f59e0b' : '#10b981',
                        borderRadius: 20, padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4
                      }}>
                        <TrendingDown size={12} /> -{stage.drop}% dropped
                      </div>
                    )}
                  </div>
                  {/* Progress bar */}
                  <div style={{ background: 'var(--border-color)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                    <div style={{ width: `${barWidth}%`, height: '100%', background: stage.color, borderRadius: 4, transition: 'width 0.8s ease' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Daily trend chart ── */}
      {dailyData.length > 0 && (
        <div className="card-section" style={{ marginBottom: 28 }}>
          <div className="section-title" style={{ marginBottom: 20 }}>
            <span>Daily Event Trend (Last 7 Days)</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={dailyData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 10, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
              <Line type="monotone" dataKey="item_viewed"      stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="Browsed Items" />
              <Line type="monotone" dataKey="cart_add"         stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} name="Cart Adds" />
              <Line type="monotone" dataKey="checkout_started" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="Checkout Started" />
              <Line type="monotone" dataKey="order_placed"     stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Orders Placed" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Stuck users table ── */}
      {data?.top_drop_off_users?.length > 0 && (
        <div className="card-section" style={{ padding: 0 }}>
          <div style={{ padding: '20px 24px 14px' }}>
            <div className="section-title" style={{ marginBottom: 4 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={18} color="#f59e0b" />
                Users Stuck in the Funnel
              </span>
              <span style={{
                background: 'rgba(239,68,68,0.1)', color: '#ef4444',
                padding: '3px 12px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700
              }}>
                {data.top_drop_off_users.length} Identified
              </span>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
              These users started the order journey but didn't complete it. Last funnel step they reached is shown.
            </p>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th style={{ minWidth: 170 }}>Last Step Reached</th>
                  <th style={{ minWidth: 130 }}>Cart Items</th>
                  <th style={{ minWidth: 160 }}>Last Seen</th>
                  <th>Journey</th>
                </tr>
              </thead>
              <tbody>
                {data.top_drop_off_users.map(user => {
                  const stageIndex = FUNNEL_STAGES.findIndex(s => s.key === user.last_event);
                  const stage = FUNNEL_STAGES[stageIndex] || {};
                  const isExpanded = expandedUser === user.user_id;
                  return (
                    <React.Fragment key={user.user_id}>
                      <tr style={{ cursor: 'pointer' }} onClick={() => setExpandedUser(isExpanded ? null : user.user_id)}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="card-avatar" style={{ width: 36, height: 36, fontSize: '0.85rem', flexShrink: 0 }}>
                              {user.name ? user.name[0].toUpperCase() : 'U'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{user.name || 'Anonymous'}</div>
                              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{user.user_id}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ fontWeight: 600 }}>📞 {user.phone || '—'}</td>
                        <td>
                          <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
                            borderRadius: 20, padding: '4px 12px', fontSize: '0.78rem', fontWeight: 700, color: '#92400e'
                          }}>
                            <span>{stage.icon || '⏸'}</span>
                            {STAGE_LABEL_MAP[user.last_event] || user.last_event}
                          </div>
                        </td>
                        <td>
                          <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f59e0b' }}>
                            {user.cart_items || 0}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 4 }}>items</span>
                        </td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{fmtTime(user.last_at)}</td>
                        <td>
                          <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            Journey
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} style={{ background: 'rgba(99,102,241,0.03)', padding: '16px 24px' }}>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12, fontWeight: 600 }}>
                              User journey for {user.name}:
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                              {FUNNEL_STAGES.map((s, idx) => {
                                const userStageIdx = FUNNEL_STAGES.findIndex(st => st.key === user.last_event);
                                const reached = idx <= userStageIdx;
                                return (
                                  <React.Fragment key={s.key}>
                                    <div style={{
                                      display: 'flex', alignItems: 'center', gap: 4,
                                      background: reached ? s.color : 'var(--border-color)',
                                      color: reached ? '#fff' : 'var(--text-muted)',
                                      borderRadius: 20, padding: '5px 12px', fontSize: '0.75rem', fontWeight: 700,
                                      opacity: reached ? 1 : 0.45,
                                      transition: 'all 0.2s'
                                    }}>
                                      <span>{s.icon}</span> {s.label}
                                    </div>
                                    {idx < FUNNEL_STAGES.length - 1 && (
                                      <ArrowRight size={14} color={idx < userStageIdx ? 'var(--text-muted)' : 'var(--border-color)'} />
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                            {stageIndex < FUNNEL_STAGES.length - 1 && (
                              <div style={{
                                marginTop: 12, padding: '10px 14px',
                                background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
                                borderRadius: 10, fontSize: '0.8rem', color: '#b91c1c', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8
                              }}>
                                <AlertTriangle size={14} />
                                Dropped after "<strong>{STAGE_LABEL_MAP[user.last_event] || user.last_event}</strong>". 
                                Next expected step was <strong>{FUNNEL_STAGES[stageIndex + 1]?.label || '—'}</strong>.
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Backend Integration Guide ── */}
      <div style={{
        marginTop: 32,
        background: 'linear-gradient(135deg, rgba(99,102,241,0.06) 0%, rgba(139,92,246,0.04) 100%)',
        border: '1px solid rgba(99,102,241,0.2)',
        borderRadius: 16, padding: '24px 28px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Activity size={20} color="#6366f1" />
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>
            📡 Backend Integration — Connect Your Mobile App
          </h3>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          To track real user events, call this endpoint from your mobile/web app whenever a user performs an action:
        </p>
        <pre style={{
          background: '#0f172a', color: '#e2e8f0', borderRadius: 12,
          padding: '16px 20px', fontSize: '0.8rem', lineHeight: 1.7,
          overflowX: 'auto', margin: 0, fontFamily: 'monospace'
        }}>{`POST https://swinzy-backend.vercel.app/api/events/track/
Content-Type: application/json

{
  "event": "cart_add",           // See event names below
  "user_id": 1042,
  "timestamp": "2026-10-03T10:30:00Z",
  "item_id": 55,
  "kitchen_id": 12,
  "item_name": "Dal Tadka",
  "screen_name": "MenuScreen"
}

// Event names to use in your app:
// page_view | item_viewed | cart_add | cart_remove
// checkout_started | address_selected | payment_method_chosen
// order_placed | payment_failed | session_start | session_end`}</pre>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          {['GET /api/events/funnel/', 'GET /api/events/cart-abandoned/', 'GET /api/events/list/'].map(ep => (
            <span key={ep} style={{
              background: 'rgba(99,102,241,0.1)', color: '#6366f1', border: '1px solid rgba(99,102,241,0.25)',
              borderRadius: 20, padding: '4px 14px', fontSize: '0.75rem', fontWeight: 700, fontFamily: 'monospace'
            }}>{ep}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
