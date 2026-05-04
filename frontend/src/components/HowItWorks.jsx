import React from 'react';

const OLD = [
  { icon: '💵', label: 'Hand cashier ₹500', human: true },
  { icon: '🃏', label: 'Cashier loads card manually', human: true },
  { icon: '🎮', label: 'Play game → paper tickets print', human: false },
  { icon: '🧮', label: 'Staff counts ticket bundle', human: true },
  { icon: '🏆', label: 'Staff verifies card & hands prize', human: true },
];

const NEW = [
  { icon: '📱', label: 'Scan QR → 8085 registers ID', port: '01H' },
  { icon: '💳', label: 'UPI payment → ledger credited', port: 'RAM' },
  { icon: '🎮', label: 'Game ends → machine wires tickets', port: '02H' },
  { icon: '🔍', label: '8085 checks balance vs cost', port: 'CMP' },
  { icon: '🎁', label: 'Gate opens. Prize dispensed.', port: '03H' },
];

export default function HowItWorks() {
  return (
    <section className="section" id="how">
      <div className="section-label">// the problem</div>
      <h2 className="section-title">Old World vs 8085 World</h2>
      <p className="section-sub">
        Three human bottlenecks replaced by three port reads. Every interaction is now a memory operation.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>

        {/* OLD */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span className="tag tag-red">❌ Before</span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-dim)' }}>Human-dependent</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {OLD.map((step, i) => (
              <div key={i} className="card" style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px 18px',
                borderColor: step.human ? 'rgba(255,69,96,0.25)' : 'var(--border)',
                background: step.human ? 'rgba(255,69,96,0.04)' : 'var(--panel)',
              }}>
                <span style={{ fontSize: 22 }}>{step.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--sans)', fontSize: 14, color: step.human ? 'var(--red)' : 'var(--text-dim)' }}>
                    {step.label}
                  </div>
                </div>
                {step.human && (
                  <span className="tag tag-red" style={{ fontSize: 9 }}>HUMAN</span>
                )}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--red)', padding: '10px 14px', background: 'rgba(255,69,96,0.06)', borderRadius: 4, borderLeft: '3px solid var(--red)' }}>
            ⏱ ~20 minutes in queues per visit
          </div>
        </div>

        {/* NEW */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span className="tag tag-green">✓ After</span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-dim)' }}>8085 autonomous</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {NEW.map((step, i) => (
              <div key={i} className="card card-green" style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px',
              }}>
                <span style={{ fontSize: 22 }}>{step.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--sans)', fontSize: 14, color: 'var(--text)' }}>
                    {step.label}
                  </div>
                </div>
                <span className="tag tag-green" style={{ fontSize: 9, minWidth: 36, textAlign: 'center' }}>{step.port}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--green)', padding: '10px 14px', background: 'rgba(0,255,170,0.06)', borderRadius: 4, borderLeft: '3px solid var(--green)' }}>
            ⚡ &lt;2 seconds end-to-end. Zero queues.
          </div>
        </div>

      </div>
    </section>
  );
}
