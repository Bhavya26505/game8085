import React, { useState } from 'react';

const MEM_BLOCKS = [
  { addr: '3000H–30FFH', color: 'var(--green)',  label: 'User Balance Ledger', desc: '1 byte per user · 256 max · auto-computed via DAD D', formula: 'HL = 3000H + (UserID − 1)' },
  { addr: '3100H–31FFH', color: 'var(--amber)',  label: 'Prize Inventory',     desc: '1 byte per prize slot · stock count · decremented on dispense', formula: 'INX H → MOV A,M → DCR A → MOV M,A' },
  { addr: '3200H',       color: 'var(--blue)',   label: 'Session Lock (Anti-cheat)', desc: 'Single byte · FFH = locked · cleared on power-up', formula: 'STA 3200H ← FFH on first scan' },
  { addr: '4000H',       color: '#5a6478',       label: 'Stack Pointer',       desc: 'LXI SP,4000H at init · safe region above data', formula: 'LXI SP, 4000H' },
];

const PORTS = [
  { port: '01H', dir: 'IN',  color: 'var(--green)', label: 'QR Scanner',      desc: 'Returns User ID (01H–FFH). 00H = no scan yet. Loop with JZ START.' },
  { port: '02H', dir: 'IN',  color: 'var(--amber)', label: 'Game Engine',      desc: 'Returns ticket count byte from winning game machine. Range: game-defined.' },
  { port: '03H', dir: 'OUT', color: 'var(--blue)',  label: 'Prize Kiosk Gate', desc: 'FFH = dispense motor ON · EEH = red light · DDH = sold out · CCH = cheat' },
];

const FEATURES = [
  { title: 'Dynamic Addressing', code: 'DAD D', desc: 'HL = 3000H + offset. Each user ID maps to a unique RAM byte automatically. No lookup table.' },
  { title: 'Overflow Guard', code: 'JNC + cap', desc: 'ADD B sets carry flag if >255. Caught with JNC — balance capped at FFH, never wraps to 00H.' },
  { title: 'Anti-Cheat Lock', code: 'STA 3200H', desc: 'First scan writes FFH to 3200H. CPI FFH on re-entry jumps to CHEAT_DETECT. Output: CCH.' },
  { title: 'Inventory Control', code: 'DCR M', desc: 'Stock byte at 3101H decremented on every successful dispense. CPI 00H blocks empty prize slots.' },
];

export default function Architecture() {
  const [activeBlock, setActiveBlock] = useState(0);

  return (
    <section className="section" id="arch">
      <div className="section-label">// architecture</div>
      <h2 className="section-title">Memory Map &amp; Port Design</h2>
      <p className="section-sub">
        The 8085's 16-bit address bus gives 64KB of RAM. We use three strategic blocks to simulate a fully autonomous ledger.
      </p>

      {/* Memory map visual */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '3rem' }}>
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginBottom: 12, letterSpacing: 2 }}>RAM ADDRESS SPACE</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {MEM_BLOCKS.map((b, i) => (
              <div
                key={i}
                onClick={() => setActiveBlock(i)}
                className="card"
                style={{
                  cursor: 'pointer',
                  padding: '12px 16px',
                  borderColor: i === activeBlock ? b.color : 'var(--border)',
                  borderLeftWidth: 3,
                  borderLeftColor: b.color,
                  background: i === activeBlock ? `${b.color}10` : 'var(--panel)',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: b.color }}>{b.addr}</span>
                  <span style={{ fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--text)' }}>{b.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="card" style={{ borderColor: MEM_BLOCKS[activeBlock].color + '50' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: MEM_BLOCKS[activeBlock].color, marginBottom: 16, letterSpacing: 2 }}>
            SELECTED BLOCK
          </div>
          <div style={{ fontFamily: 'var(--display)', fontSize: 18, color: 'var(--text-bright)', marginBottom: 8 }}>
            {MEM_BLOCKS[activeBlock].addr}
          </div>
          <div style={{ fontFamily: 'var(--sans)', fontSize: 14, color: 'var(--text-dim)', lineHeight: 1.6, marginBottom: 20 }}>
            {MEM_BLOCKS[activeBlock].desc}
          </div>
          <div className="code-block">
            <span className="code-comment">; Assembly formula</span><br />
            <span className="code-instr">{MEM_BLOCKS[activeBlock].formula}</span>
          </div>
        </div>
      </div>

      {/* Port map */}
      <div style={{ marginBottom: '3rem' }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginBottom: 12, letterSpacing: 2 }}>I/O PORT MAP</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
          {PORTS.map((p, i) => (
            <div key={i} className="card" style={{ borderLeftColor: p.color, borderLeftWidth: 3 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <span className="tag" style={{ background: `${p.color}18`, color: p.color, border: `1px solid ${p.color}44` }}>
                  {p.dir} {p.port}
                </span>
              </div>
              <div style={{ fontFamily: 'var(--sans)', fontSize: 14, color: 'var(--text-bright)', marginBottom: 6 }}>{p.label}</div>
              <div style={{ fontFamily: 'var(--sans)', fontSize: 12, color: 'var(--text-dim)', lineHeight: 1.6 }}>{p.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Automation features */}
      <div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginBottom: 12, letterSpacing: 2 }}>AUTOMATION FEATURES</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
          {FEATURES.map((f, i) => (
            <div key={i} className="card" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span className="tag tag-green" style={{ fontSize: 10 }}>{f.code}</span>
                <span style={{ fontFamily: 'var(--sans)', fontSize: 14, color: 'var(--text-bright)', fontWeight: 500 }}>{f.title}</span>
              </div>
              <p style={{ fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--text-dim)', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
