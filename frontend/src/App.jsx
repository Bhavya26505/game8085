import React, { useState } from 'react';
import Hero from './components/Hero';
import HowItWorks from './components/HowItWorks';
import Architecture from './components/Architecture';
import LiveDemo from './components/LiveDemo';
import AuditLog from './components/AuditLog';
import './App.css';

export const API = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export default function App() {
  const [demoUser, setDemoUser] = useState(null);
  const [auditRefresh, setAuditRefresh] = useState(0);

  const onUserScanned = (user) => {
    setDemoUser(user);
  };

  const onAction = () => {
    setAuditRefresh(r => r + 1);
  };

  return (
    <div className="app">
      <nav className="nav">
        <div className="nav-logo">
          <span className="nav-chip">8085</span>
          <span className="nav-title">QR Game Zone</span>
        </div>
        <div className="nav-links">
          <a href="#how">How It Works</a>
          <a href="#arch">Architecture</a>
          <a href="#demo">Live Demo</a>
        </div>
      </nav>

      <Hero />
      <HowItWorks />
      <Architecture />
      <LiveDemo onUserScanned={onUserScanned} onAction={onAction} />
      <AuditLog refreshTrigger={auditRefresh} />

      <footer className="footer">
        <div className="footer-inner">
          <span className="footer-chip">Intel 8085</span>
          <p>Autonomous Game Zone Ledger — Eliminating human intervention one port at a time.</p>
          <p className="footer-sub">Backend: FastAPI · Frontend: React · Memory: 3000H–31FFH</p>
        </div>
      </footer>
    </div>
  );
}
