import React, { useEffect, useState } from 'react';
import { API } from '../App';

export default function AuditLog({ refreshTrigger }) {
  const [log, setLog] = useState([]);

  useEffect(() => {
    fetch(`${API}/audit`)
      .then(r => r.json())
      .then(d => setLog((d.log || []).reverse()))
      .catch(() => {});
  }, [refreshTrigger]);

  const ACTION_META = {
    SCAN:        { color: 'var(--green)',  symbol: '◉' },
    GAME_WIN:    { color: 'var(--amber)',  symbol: '▲' },
    REDEEM_OK:   { color: 'var(--blue)',   symbol: '★' },
    REDEEM_FAIL: { color: 'var(--red)',    symbol: '✗' },
  };

  return (
    <section className="section" style={{ borderTop: '1px solid var(--border)' }}>
      <div className="section-label">// audit trail</div>
      <h2 className="section-title">Transaction Ledger</h2>
      <p className="section-sub">Every 8085 decision logged in real time. The system's full event history.</p>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '60px 80px 100px 1fr auto', gap: 0 }}>
          {/* Header */}
          {['TIME', 'USER', 'ACTION', 'DETAIL', 'STATUS'].map(h => (
            <div key={h} style={{
              padding: '10px 14px',
              fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)',
              letterSpacing: 2, borderBottom: '1px solid var(--border)',
              background: 'var(--panel2)',
            }}>{h}</div>
          ))}

          {/* Rows */}
          {log.length === 0 && (
            <div style={{ gridColumn: '1/-1', padding: '24px', fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--text-dim)', textAlign: 'center' }}>
              No transactions yet. Run the demo above.
            </div>
          )}
          {log.map((entry, i) => {
            const meta = ACTION_META[entry.action] || { color: 'var(--text-dim)', symbol: '·' };
            return (
              <React.Fragment key={i}>
                <div style={{ padding: '10px 14px', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-dim)', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  {entry.ts}
                </div>
                <div style={{ padding: '10px 14px', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--green)', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  #{entry.user_id}
                </div>
                <div style={{ padding: '10px 14px', fontFamily: 'var(--mono)', fontSize: 11, color: meta.color, borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  {meta.symbol} {entry.action}
                </div>
                <div style={{ padding: '10px 14px', fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--text)', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  {entry.detail}
                </div>
                <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center' }}>
                  <span className={`tag ${entry.success ? 'tag-green' : 'tag-red'}`} style={{ fontSize: 9 }}>
                    {entry.success ? 'OK' : 'DENIED'}
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
}
