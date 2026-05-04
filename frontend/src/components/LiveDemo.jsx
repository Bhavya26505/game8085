import React, { useState, useEffect } from 'react';
import { API } from '../App';

const GAMES = {
  1: { name: 'Basketball Hoops', emoji: '🏀' },
  2: { name: 'Whack-a-Mole',    emoji: '🔨' },
  3: { name: 'Skee-Ball',       emoji: '🎳' },
  4: { name: 'Air Hockey',      emoji: '🏒' },
};

function TerminalLine({ type, text, delay = 0 }) {
  const colors = { ok: 'var(--green)', err: 'var(--red)', warn: 'var(--amber)', info: 'var(--text-dim)' };
  const prefixes = { ok: '✓', err: '✗', warn: '!', info: '>' };
  return (
    <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: colors[type] || 'var(--text-dim)', lineHeight: 1.7, animationDelay: `${delay}ms` }} className="fade-up">
      <span style={{ opacity: 0.6, marginRight: 8 }}>{prefixes[type]}</span>{text}
    </div>
  );
}

function BalanceMeter({ balance }) {
  const pct = Math.min(100, (balance / 255) * 100);
  const color = pct > 60 ? 'var(--green)' : pct > 30 ? 'var(--amber)' : 'var(--red)';
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)' }}>BALANCE</span>
        <span style={{ fontFamily: 'var(--display)', fontSize: 16, color }}>
          {balance} <span style={{ fontSize: 11, opacity: 0.6 }}>/ 255</span>
        </span>
      </div>
      <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`, background: color,
          borderRadius: 3, transition: 'width 0.5s ease, background 0.3s',
          boxShadow: `0 0 8px ${color}80`,
        }} />
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)', marginTop: 4 }}>
        RAM[30{String.fromCharCode(48)}H] = 0x{balance.toString(16).toUpperCase().padStart(2,'0')}
      </div>
    </div>
  );
}

export default function LiveDemo({ onAction }) {
  const [userId, setUserId] = useState('42');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [prizes, setPrizes] = useState({});
  const [selectedGame, setSelectedGame] = useState(1);
  const [selectedPrize, setSelectedPrize] = useState(1);
  const [step, setStep] = useState(0); // 0=scan, 1=play, 2=redeem

  useEffect(() => {
    fetch(`${API}/inventory`)
      .then(r => r.json())
      .then(d => setPrizes(d.prizes))
      .catch(() => {});
  }, [user]);

  const addLog = (type, text) => {
    setLogs(prev => [...prev.slice(-20), { type, text, id: Date.now() }]);
  };

  const apiCall = async (url, method = 'GET', body = null) => {
    setLoading(true);
    try {
      const opts = { method, headers: { 'Content-Type': 'application/json' } };
      if (body) opts.body = JSON.stringify(body);
      const r = await fetch(`${API}${url}`, opts);
      const d = await r.json();
      setLoading(false);
      return { ok: r.ok, data: d };
    } catch {
      setLoading(false);
      return { ok: false, data: { detail: 'Cannot reach backend. Start: uvicorn main:app --reload' } };
    }
  };

  const handleScan = async () => {
    const uid = parseInt(userId);
    if (!uid || uid < 1 || uid > 255) {
      addLog('err', 'User ID must be 1–255 (8-bit constraint)');
      return;
    }
    addLog('info', `IN 01H → polling scanner for ID ${uid}...`);
    const { ok, data } = await apiCall('/scan', 'POST', { user_id: uid });
    if (ok) {
      setUser({ ...data, user_id: uid });
      addLog('ok', `SCAN OK → Locker at ${data.locker_address} · Balance: ${data.balance} tickets`);
      if (data.is_new_user) addLog('ok', `New user registered in RAM`);
      setStep(1);
      onAction();
    } else {
      addLog('err', data.detail || 'Scan failed');
    }
  };

  const handleGameWin = async () => {
    if (!user) return;
    addLog('info', `IN 02H → game machine #${selectedGame} sending win signal...`);
    const { ok, data } = await apiCall('/game/win', 'POST', { user_id: user.user_id, game_id: selectedGame });
    if (ok) {
      setUser(u => ({ ...u, balance: data.new_balance }));
      addLog('ok', `${data.game_emoji} ${data.game}: +${data.tickets_won} tickets`);
      addLog('ok', `ADD B: ${data.old_balance} + ${data.tickets_won} = ${data.new_balance} → MOV M,A`);
      if (data.overflow_protected) addLog('warn', `Overflow detected! Capped at FFH (255)`);
      setStep(2);
      onAction();
    } else {
      addLog('err', data.detail || 'Game win failed');
    }
  };

  const handleRedeem = async () => {
    if (!user) return;
    const prize = prizes[selectedPrize];
    addLog('info', `OUT 03H → kiosk checking prize #${selectedPrize} (${prize?.name})...`);
    addLog('info', `CMP C: balance(${user.balance}) vs cost(${prize?.cost})`);
    const { ok, data } = await apiCall('/prize/redeem', 'POST', { user_id: user.user_id, prize_id: selectedPrize });
    if (ok) {
      if (data.approved) {
        setUser(u => ({ ...u, balance: data.new_balance }));
        addLog('ok', `Signal FFH → Gate OPEN! Dispensing ${data.prize_emoji} ${data.prize}`);
        addLog('ok', `SUB C: ${data.old_balance} − ${data.cost} = ${data.new_balance} · Stock: ${data.stock_remaining} remaining`);
        // refresh prizes
        fetch(`${API}/inventory`).then(r=>r.json()).then(d=>setPrizes(d.prizes)).catch(()=>{});
      } else {
        const sigColors = { EEH: 'err', DDH: 'warn', CCH: 'err' };
        addLog(sigColors[data.signal] || 'err', `Signal ${data.signal} → ${data.message}`);
        if (data.needed) addLog('info', `Need ${data.needed} more tickets`);
      }
      onAction();
    } else {
      addLog('err', data.detail || 'Redemption failed');
    }
  };

  const handleReset = async () => {
    await apiCall('/reset', 'POST');
    setUser(null); setLogs([]); setStep(0);
    addLog('warn', 'System reset. RAM cleared. Power cycle complete.');
    onAction();
  };

  return (
    <section className="section" id="demo" style={{ borderTop: '1px solid var(--border)' }}>
      <div className="section-label">// live simulation</div>
      <h2 className="section-title">Interactive 8085 Demo</h2>
      <p className="section-sub">
        This simulator hits a real FastAPI backend that mimics the 8085 RAM ledger.
        Follow the three steps — scan, play, redeem.
      </p>

      {/* Step indicator */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 32, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }}>
        {['01 Scan QR', '02 Play Game', '03 Redeem Prize'].map((s, i) => (
          <div key={i} style={{
            flex: 1, padding: '12px 0', textAlign: 'center',
            fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: 1,
            background: step === i ? 'rgba(0,255,170,0.08)' : step > i ? 'rgba(0,255,170,0.04)' : 'var(--panel)',
            color: step === i ? 'var(--green)' : step > i ? 'var(--green-dim)' : 'var(--text-dim)',
            borderRight: i < 2 ? '1px solid var(--border)' : 'none',
            transition: 'all 0.3s',
          }}>
            {step > i ? '✓ ' : ''}{s}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>

        {/* Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* STEP 1: Scan */}
          <div className="card" style={{ borderColor: step === 0 ? 'rgba(0,255,170,0.4)' : 'var(--border)' }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <span className="tag tag-green">PORT 01H</span>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-dim)' }}>QR Scanner</span>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                className="inp"
                type="number" min="1" max="255"
                value={userId}
                onChange={e => setUserId(e.target.value)}
                placeholder="User ID (1–255)"
                style={{ maxWidth: 160 }}
              />
              <button className="btn btn-green" onClick={handleScan} disabled={loading} style={{ whiteSpace: 'nowrap' }}>
                {loading ? '...' : 'IN 01H →'}
              </button>
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginTop: 8 }}>
              Simulates: QR scan → user ID on data bus
            </div>
          </div>

          {/* STEP 2: Game */}
          <div className="card" style={{ borderColor: step === 1 ? 'rgba(255,184,0,0.4)' : 'var(--border)', opacity: step < 1 ? 0.5 : 1 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <span className="tag tag-amber">PORT 02H</span>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-dim)' }}>Game Engine</span>
            </div>
            <select
              className="inp"
              value={selectedGame}
              onChange={e => setSelectedGame(Number(e.target.value))}
              style={{ marginBottom: 10 }}
              disabled={!user}
            >
              {Object.entries(GAMES).map(([id, g]) => (
                <option key={id} value={id}>{g.emoji} {g.name}</option>
              ))}
            </select>
            <button className="btn btn-outline" onClick={handleGameWin} disabled={!user || loading} style={{ width: '100%' }}>
              {loading ? '...' : 'IN 02H → Play & Win'}
            </button>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginTop: 8 }}>
              Simulates: game win → random ticket count to CPU
            </div>
          </div>

          {/* STEP 3: Redeem */}
          <div className="card" style={{ borderColor: step === 2 ? 'rgba(61,158,255,0.4)' : 'var(--border)', opacity: step < 2 ? 0.5 : 1 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <span className="tag tag-blue">PORT 03H</span>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-dim)' }}>Prize Kiosk</span>
            </div>
            <select
              className="inp"
              value={selectedPrize}
              onChange={e => setSelectedPrize(Number(e.target.value))}
              style={{ marginBottom: 10 }}
              disabled={!user}
            >
              {Object.entries(prizes).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.emoji} {p.name} — {p.cost} tickets (stock: {p.stock})
                </option>
              ))}
            </select>
            <button className="btn btn-green" onClick={handleRedeem} disabled={!user || loading} style={{ width: '100%' }}>
              {loading ? '...' : 'OUT 03H → Redeem Prize'}
            </button>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginTop: 8 }}>
              Simulates: CMP C → JC NO_PRIZE or SUB C + dispense
            </div>
          </div>

          {/* Reset */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-red" onClick={handleReset}>⟳ Power Cycle (Reset RAM)</button>
          </div>
        </div>

        {/* Right: User state + terminal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* User locker */}
          <div className="card card-green" style={{ minHeight: 140 }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginBottom: 14, letterSpacing: 2 }}>
              USER LOCKER STATE
            </div>
            {user ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>USER ID</div>
                    <div style={{ fontFamily: 'var(--display)', fontSize: 20, color: 'var(--green)' }}>#{user.user_id}</div>
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>RAM ADDRESS</div>
                    <div style={{ fontFamily: 'var(--display)', fontSize: 16, color: 'var(--amber)' }}>{user.locker_address}</div>
                  </div>
                </div>
                <BalanceMeter balance={user.balance} />
              </div>
            ) : (
              <div style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--text-dim)', textAlign: 'center', padding: '20px 0' }}>
                No user scanned<span className="cursor"> _</span>
              </div>
            )}
          </div>

          {/* Inventory preview */}
          <div className="card" style={{ maxHeight: 180, overflowY: 'auto' }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginBottom: 12, letterSpacing: 2 }}>
              PRIZE INVENTORY (3100H–31FFH)
            </div>
            {Object.entries(prizes).map(([id, p]) => (
              <div key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ fontFamily: 'var(--sans)', fontSize: 13 }}>{p.emoji} {p.name}</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="tag tag-amber" style={{ fontSize: 9 }}>{p.cost}t</span>
                  <span className={`tag ${p.stock > 0 ? 'tag-green' : 'tag-red'}`} style={{ fontSize: 9 }}>
                    {p.stock > 0 ? `×${p.stock}` : 'SOLD OUT'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Terminal log */}
          <div className="card" style={{ flex: 1, minHeight: 200 }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)', marginBottom: 10, letterSpacing: 2 }}>
              8085 EXECUTION LOG
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 240, overflowY: 'auto' }}>
              {logs.length === 0 && (
                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-dim)' }}>
                  Waiting for input...<span className="cursor">█</span>
                </span>
              )}
              {logs.map((l, i) => (
                <TerminalLine key={l.id} type={l.type} text={l.text} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
