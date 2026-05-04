# 8085 QR Game Zone Manager

A full-stack web project showcasing an Intel 8085 microprocessor acting as an autonomous game zone ledger. No cashiers, no ticket counters, no prize staff — just QR codes and memory operations.

## Project Structure

```
gamezone/
├── backend/
│   ├── main.py          ← FastAPI app (8085 ledger simulation)
│   └── requirements.txt
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── App.jsx              ← Root + layout
    │   ├── App.css              ← Global styles (retro-arcade theme)
    │   └── components/
    │       ├── Hero.jsx         ← Landing with ASM typewriter
    │       ├── HowItWorks.jsx   ← Old vs New comparison
    │       ├── Architecture.jsx ← Memory map + port design
    │       ├── LiveDemo.jsx     ← Interactive 3-step simulator
    │       └── AuditLog.jsx     ← Real-time transaction table
    └── package.json
```

## Setup

### Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
# Runs at http://localhost:8000
# Docs at http://localhost:8000/docs
```

### Frontend (React)

```bash
cd frontend
npm install
npm start
# Runs at http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Port Equiv | Description |
|--------|----------|------------|-------------|
| POST | `/scan` | IN 01H | Register QR scan, open user locker |
| POST | `/game/win` | IN 02H | Credit game winnings to balance |
| POST | `/prize/redeem` | OUT 03H | Check balance + dispense prize |
| GET | `/user/{id}` | RAM read | View user state + history |
| GET | `/inventory` | 3100H | Prize stock levels |
| GET | `/audit` | Full log | All transactions |
| GET | `/ledger` | 3000H–30FFH | Full RAM state |
| POST | `/reset` | Power cycle | Clear all RAM |

## 8085 Memory Map (Simulated)

```
3000H–30FFH  User Balance Ledger  (1 byte × 256 users)
3100H–31FFH  Prize Inventory      (stock counts)
3200H        Session Lock         (anti-cheat byte)
4000H        Stack Pointer base
```

## Output Signals (Port 03H)

| Signal | Meaning |
|--------|---------|
| FFH | Prize dispensed ✅ |
| EEH | Insufficient balance ❌ |
| DDH | Prize out of stock 📭 |
| CCH | Cheat/replay detected 🚫 |
