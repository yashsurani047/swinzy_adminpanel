import React, { useMemo } from 'react';
import { TrendingDown, ArrowRight, ShoppingCart, AlertTriangle } from 'lucide-react';
import { FUNNEL_STAGES, getMockFunnelData } from '../../services/analyticsService';

export default function FunnelSummaryCard({ onViewAnalytics }) {
  // In production replace getMockFunnelData() with live fetched data passed as props
  const data = useMemo(() => getMockFunnelData(), []);
  const funnel = data.funnel;

  const stages = FUNNEL_STAGES.map((s, i) => {
    const count = funnel[s.key] || 0;
    const prev  = i > 0 ? (funnel[FUNNEL_STAGES[i - 1].key] || 0) : count;
    const drop  = i > 0 && prev > 0 ? ((prev - count) / prev * 100).toFixed(0) : null;
    return { ...s, count, drop };
  });

  const topCount    = stages[0]?.count || 1;
  const bottomCount = stages[stages.length - 1]?.count || 0;
  const overallConv = (bottomCount / topCount * 100).toFixed(1);

  return (
    <div style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: 18,
      padding: '20px 24px',
      boxShadow: 'var(--card-shadow)',
      marginBottom: 24,
    }}>
      {/* header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.1))',
            color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <ShoppingCart size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>Order Funnel Drop-off</h3>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>Where are users getting stuck?</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            background: 'rgba(239,68,68,0.1)', color: '#ef4444',
            borderRadius: 20, padding: '4px 12px', fontSize: '0.75rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 5
          }}>
            <AlertTriangle size={12} /> {data.cart_abandoned_count} Abandoned
          </div>
          <button
            className="btn-secondary"
            style={{ padding: '5px 12px', fontSize: '0.78rem' }}
            onClick={onViewAnalytics}
          >
            Full Report
          </button>
        </div>
      </div>

      {/* mini funnel bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {stages.map((s, i) => {
          const barPct = (s.count / topCount * 100).toFixed(0);
          return (
            <div key={s.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span>{s.icon}</span> {s.label}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {s.count.toLocaleString('en-IN')}
                  </span>
                  {s.drop !== null && (
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 700,
                      color: parseInt(s.drop) > 25 ? '#ef4444' : '#f59e0b',
                      display: 'flex', alignItems: 'center', gap: 2
                    }}>
                      <TrendingDown size={10} /> -{s.drop}%
                    </span>
                  )}
                </div>
              </div>
              <div style={{ background: 'var(--border-color)', borderRadius: 4, height: 7 }}>
                <div style={{
                  width: `${barPct}%`, height: '100%', borderRadius: 4,
                  background: s.color,
                  transition: 'width 1s cubic-bezier(0.4,0,0.2,1)'
                }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* footer conversion rate */}
      <div style={{
        marginTop: 16, paddingTop: 14,
        borderTop: '1px solid var(--border-color)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Overall conversion: <strong style={{ color: 'var(--text-main)' }}>Browse → Order</strong>
        </span>
        <span style={{
          background: parseFloat(overallConv) > 25 ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
          color: parseFloat(overallConv) > 25 ? '#059669' : '#ef4444',
          padding: '4px 14px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 800
        }}>
          {overallConv}%
        </span>
      </div>
    </div>
  );
}
