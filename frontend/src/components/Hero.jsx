import React, { useEffect, useState } from 'react';

const ASM_LINES = [
  { cls: 'code-comment', text: '; QR GAME ZONE MANAGER v2.0' },
  { cls: 'code-label',   text: 'START:' },
  { cls: 'code-instr',   text: '  IN ', extra: { cls: 'code-addr', t: '01H' }, trail: '   ; poll QR scanner' },
  { cls: 'code-instr',   text: '  CPI ', extra: { cls: 'code-val', t: '00H' } },
  { cls: 'code-instr',   text: '  JZ ', extra: { cls: 'code-label', t: 'START' } },
  { cls: 'code-instr',   text: '  LXI H, ', extra: { cls: 'code-addr', t: '3000H' }, trail: ' ; open locker' },
  { cls: 'code-instr',   text: '  DAD D', trail: '          ; HL = user address' },
  { cls: 'code-instr',   text: '  IN ', extra: { cls: 'code-addr', t: '02H' }, trail: '   ; game winnings' },
  { cls: 'code-instr',   text: '  ADD B' },
  { cls: 'code-instr',   text: '  MOV M,A', trail: '       ; update balance' },
  { cls: 'code-instr',   text: '  CMP C', trail: '         ; balance check' },
  { cls: 'code-instr',   text: '  JC ', extra: { cls: 'code-label', t: 'NO_PRIZE' } },
  { cls: 'code-instr',   text: '  SUB C' },
  { cls: 'code-instr',   text: '  OUT ', extra: { cls: 'code-addr', t: '03H' }, trail: '  ; dispense!' },
  { cls: 'code-instr',   text: '  HLT' },
];

export default function Hero() {
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setVisible(i);
      if (i >= ASM_LINES.length) clearInterval(id);
    }, 120);
    return () => clearInterval(id);
  }, []);

  return (
    <section style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      padding: '100px 2rem 60px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background grid */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `
          linear-gradient(rgba(0,255,170,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,255,170,0.03) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
        pointerEvents: 'none',
      }} />

      <div style={{ maxWidth: 1100, margin: '0 auto', width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>

        {/* Left — text */}
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
            <span className="tag tag-green">Intel 8085</span>
            <span className="tag tag-amber">Embedded Systems</span>
            <span className="tag tag-blue">FastAPI + React</span>
          </div>

          <h1 style={{
            fontFamily: 'var(--display)',
            fontSize: 'clamp(28px, 5vw, 52px)',
            color: 'var(--text-bright)',
            lineHeight: 1.1,
            marginBottom: 20,
          }}>
            The <span style={{ color: 'var(--green)' }}>Silent</span><br />
            Game Zone<br />
            Manager
          </h1>

          <p style={{ fontSize: 16, color: 'var(--text-dim)', lineHeight: 1.7, marginBottom: 32, maxWidth: 440 }}>
            An Intel 8085 microprocessor acting as an autonomous ledger —
            eliminating cashiers, ticket counters, and prize staff entirely.
            QR codes. Zero humans. Instant transactions.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a href="#demo">
              <button className="btn btn-green pulse">▶ Launch Demo</button>
            </a>
            <a href="#arch">
              <button className="btn btn-outline">Memory Map →</button>
            </a>
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginTop: 48 }}>
            {[
              { val: '0', label: 'Human staff needed' },
              { val: '256', label: 'Max users (8-bit)' },
              { val: '<2s', label: 'Prize redemption' },
            ].map(s => (
              <div key={s.label} style={{ borderLeft: '2px solid var(--border)', paddingLeft: 14 }}>
                <div style={{ fontFamily: 'var(--display)', fontSize: 22, color: 'var(--green)' }}>{s.val}</div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right — live ASM typewriter */}
        <div className="card" style={{ position: 'relative' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginBottom: 14, display: 'flex', gap: 8 }}>
            <span style={{ color: '#3a4454' }}>●</span>
            <span style={{ color: '#3a4454' }}>●</span>
            <span style={{ color: 'var(--green)', opacity: 0.6 }}>●</span>
            <span style={{ marginLeft: 8 }}>gamezone.asm</span>
          </div>
          <div className="code-block" style={{ minHeight: 360 }}>
            {ASM_LINES.slice(0, visible).map((l, i) => (
              <div key={i} style={{ fontFamily: 'var(--mono)', fontSize: 13, lineHeight: 1.8 }}>
                <span className={l.cls}>{l.text}</span>
                {l.extra && <span className={l.extra.cls}>{l.extra.t}</span>}
                {l.trail && <span className="code-comment">{l.trail}</span>}
              </div>
            ))}
            {visible < ASM_LINES.length && <span className="cursor" style={{ color: 'var(--green)' }}>█</span>}
          </div>
        </div>

      </div>
    </section>
  );
}
