import React, { useEffect, useState } from 'react';
import { TrendingDown, ShoppingCart, AlertTriangle } from 'lucide-react';
import { FUNNEL_STAGES, fetchFunnelData, getMockFunnelData } from '../../services/analyticsService';

export default function FunnelSummaryCard({ onViewAnalytics }) {
  const [data, setData] = useState(() => getMockFunnelData());
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchFunnelData('7d').then((live) => {
      if (mounted && live && live.funnel) {
        setData(live);
        setIsLive(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const funnel = data.funnel || {};
  const stages = FUNNEL_STAGES.map((s, i) => {
    const count = funnel[s.key] || 0;
    const prev = i > 0 ? (funnel[FUNNEL_STAGES[i - 1].key] || 0) : count;
    const drop = i > 0 && prev > 0 ? (((prev - count) / prev) * 100).toFixed(0) : null;
    return { ...s, count, drop };
  });

  const topCount = stages[0]?.count || 1;
  const bottomCount = stages[stages.length - 1]?.count || 0;
  const overallConv = ((bottomCount / topCount) * 100).toFixed(1);

  return (
    <div style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: 18,
      padding: '22px 24px',
      boxShadow: 'var(--card-shadow)',
      marginBottom: 24,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.16), rgba(139,92,246,0.12))',
            color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <ShoppingCart size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-main)' }}>Order Funnel Drop-off</h3>
              <span style={{
                fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: 20,
                background: isLive ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.14)',
                color: isLive ? '#047857' : '#b45309'
              }}>
                {isLive ? 'LIVE (7D)' : 'SAMPLE'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>Where users convert or drop off across the checkout journey</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            background: 'rgba(239,68,68,0.1)', color: '#ef4444',
            borderRadius: 20, padding: '4px 12px', fontSize: '0.75rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 5
          }}>
            <AlertTriangle size={12} /> {data.cart_abandoned_count || 0} Abandoned
          </div>
          <button
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            onClick={onViewAnalytics}
          >
            Full Report
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {stages.map((s) => {
          const barPct = Math.min(100, Math.round((s.count / topCount) * 100));
          return (
            <div key={s.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>{s.icon}</span> {s.label}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-main)', fontVariantNumeric: 'tabular-nums' }}>
                    {s.count.toLocaleString('en-IN')}
                  </span>
                  {s.drop !== null && (
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 700,
                      color: parseInt(s.drop, 10) > 25 ? '#ef4444' : '#f59e0b',
                      display: 'flex', alignItems: 'center', gap: 2
                    }}>
                      <TrendingDown size={10} /> -{s.drop}%
                    </span>
                  )}
                </div>
              </div>
              <div style={{ background: 'var(--border-color)', borderRadius: 6, height: 7, overflow: 'hidden' }}>
                <div style={{
                  width: `${barPct}%`, height: '100%', borderRadius: 6,
                  background: s.color,
                  transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)'
                }} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        marginTop: 16, paddingTop: 14,
        borderTop: '1px solid var(--border-color)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Overall conversion: <strong style={{ color: 'var(--text-main)' }}>Browse → Order</strong>
        </span>
        <span style={{
          background: parseFloat(overallConv) > 25 ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
          color: parseFloat(overallConv) > 25 ? '#059669' : '#ef4444',
          padding: '4px 14px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 800
        }}>
          {overallConv}%
        </span>
      </div>
    </div>
  );
}
