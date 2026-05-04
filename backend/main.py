"""
QR Game Zone Manager — FastAPI Backend
Simulates the Intel 8085 RAM Ledger in Python.

Memory Map (mimicked as Python dicts):
  LEDGER[user_id]    → balance (0–255, like a single RAM byte)
  INVENTORY[prize_id] → { name, cost, stock, emoji }
  SESSION_LOCK[user_id] → bool (anti-cheat)
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import time

app = FastAPI(title="8085 Game Zone Ledger API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── 8085 RAM Simulation ──────────────────────────────────────
# Equivalent to address block 3000H–30FFH
LEDGER: dict[int, int] = {}          # user_id → balance (0–255)
SESSION_LOG: dict[int, list] = {}    # user_id → event history

# Equivalent to address block 3100H–31FFH
INVENTORY: dict[int, dict] = {
    1: {"name": "Rubber Duck",      "cost": 20,  "stock": 10, "emoji": "🦆"},
    2: {"name": "Fidget Spinner",   "cost": 50,  "stock": 5,  "emoji": "🌀"},
    3: {"name": "Plush Bear",       "cost": 100, "stock": 3,  "emoji": "🧸"},
    4: {"name": "RC Car",           "cost": 200, "stock": 2,  "emoji": "🚗"},
    5: {"name": "Gaming Headset",   "cost": 250, "stock": 1,  "emoji": "🎧"},
}

# Anti-cheat: session lock (address 3200H per user)
SESSION_LOCK: dict[int, bool] = {}

# Game machines (Port 02H sources)
GAMES: dict[int, dict] = {
    1: {"name": "Basketball Hoops", "min": 10, "max": 50,  "emoji": "🏀"},
    2: {"name": "Whack-a-Mole",    "min": 5,  "max": 30,  "emoji": "🔨"},
    3: {"name": "Skee-Ball",        "min": 15, "max": 60,  "emoji": "🎳"},
    4: {"name": "Air Hockey",       "min": 20, "max": 80,  "emoji": "🏒"},
}

# ── Event log (global audit trail) ──────────────────────────
AUDIT_LOG: list[dict] = []

def log_event(user_id: int, action: str, detail: str, success: bool):
    entry = {
        "ts": time.strftime("%H:%M:%S"),
        "user_id": user_id,
        "action": action,
        "detail": detail,
        "success": success
    }
    AUDIT_LOG.append(entry)
    if user_id not in SESSION_LOG:
        SESSION_LOG[user_id] = []
    SESSION_LOG[user_id].append(entry)

def cap_balance(val: int) -> int:
    """Mimic 8085 single-byte overflow cap (max 0xFF = 255)."""
    return min(255, max(0, val))

# ── Request Models ───────────────────────────────────────────
class ScanRequest(BaseModel):
    user_id: int  # 1–255 (like QR encoding)

class GameWinRequest(BaseModel):
    user_id: int
    game_id: int
    score: Optional[int] = None  # None = auto-simulate

class RedeemRequest(BaseModel):
    user_id: int
    prize_id: int

# ── Endpoints ────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "8085 Ledger Online", "users": len(LEDGER), "version": "2.0"}

@app.post("/scan")
def scan_user(req: ScanRequest):
    """
    Port 01H equivalent — register a user scan.
    Creates a new ledger entry if first visit.
    """
    uid = req.user_id
    if uid < 1 or uid > 255:
        raise HTTPException(400, "User ID must be 1–255 (8-bit constraint)")

    is_new = uid not in LEDGER
    if is_new:
        LEDGER[uid] = 0
        SESSION_LOCK[uid] = False

    log_event(uid, "SCAN", f"User #{uid} {'registered' if is_new else 'scanned in'}", True)

    return {
        "port": "01H",
        "user_id": uid,
        "balance": LEDGER[uid],
        "is_new_user": is_new,
        "locker_address": f"30{(uid-1):02X}H",  # Simulated RAM address
        "message": f"{'New user registered' if is_new else 'Welcome back'}! Locker at 30{(uid-1):02X}H"
    }

@app.post("/game/win")
def game_win(req: GameWinRequest):
    """
    Port 02H equivalent — game machine sends ticket count.
    Adds winnings to user ledger with overflow protection.
    """
    uid = req.user_id
    if uid not in LEDGER:
        raise HTTPException(404, "User not found. Scan first.")

    if req.game_id not in GAMES:
        raise HTTPException(404, "Game machine not found.")

    game = GAMES[req.game_id]

    # Simulate ticket win if score not provided
    import random
    tickets = req.score if req.score is not None else random.randint(game["min"], game["max"])
    tickets = max(0, min(tickets, 255))

    old_balance = LEDGER[uid]
    new_balance = cap_balance(old_balance + tickets)
    overflow = (old_balance + tickets) > 255

    LEDGER[uid] = new_balance
    log_event(uid, "GAME_WIN", f"{game['emoji']} {game['name']}: +{tickets} tickets", True)

    return {
        "port": "02H",
        "user_id": uid,
        "game": game["name"],
        "game_emoji": game["emoji"],
        "tickets_won": tickets,
        "old_balance": old_balance,
        "new_balance": new_balance,
        "overflow_protected": overflow,
        "asm_op": f"ADD B  ; {old_balance} + {tickets} = {new_balance} (capped at FFH)",
    }

@app.post("/prize/redeem")
def redeem_prize(req: RedeemRequest):
    """
    Port 03H equivalent — prize kiosk decision logic.
    Returns FFH (dispense) or EEH (deny) or DDH (out of stock).
    """
    uid = req.user_id
    pid = req.prize_id

    if uid not in LEDGER:
        raise HTTPException(404, "User not found. Scan first.")
    if pid not in INVENTORY:
        raise HTTPException(404, "Prize not found.")

    prize = INVENTORY[pid]
    balance = LEDGER[uid]

    # Out of stock check (address 3101H equivalent)
    if prize["stock"] <= 0:
        log_event(uid, "REDEEM_FAIL", f"Out of stock: {prize['name']}", False)
        return {
            "port": "03H",
            "signal": "DDH",
            "approved": False,
            "reason": "out_of_stock",
            "prize": prize["name"],
            "balance": balance,
            "asm_label": "OUT_OF_STOCK",
            "message": f"😔 {prize['name']} is sold out!"
        }

    # Balance check — CMP C equivalent
    if balance < prize["cost"]:
        log_event(uid, "REDEEM_FAIL", f"Low balance for {prize['name']}: {balance}/{prize['cost']}", False)
        return {
            "port": "03H",
            "signal": "EEH",
            "approved": False,
            "reason": "insufficient_balance",
            "prize": prize["name"],
            "balance": balance,
            "cost": prize["cost"],
            "needed": prize["cost"] - balance,
            "asm_label": "NO_PRIZE",
            "message": f"❌ Need {prize['cost'] - balance} more tickets!"
        }

    # Approved — SUB C + dispense
    LEDGER[uid] = cap_balance(balance - prize["cost"])
    INVENTORY[pid]["stock"] -= 1

    log_event(uid, "REDEEM_OK", f"Dispensed: {prize['emoji']} {prize['name']} for {prize['cost']} tickets", True)

    return {
        "port": "03H",
        "signal": "FFH",
        "approved": True,
        "prize": prize["name"],
        "prize_emoji": prize["emoji"],
        "cost": prize["cost"],
        "old_balance": balance,
        "new_balance": LEDGER[uid],
        "stock_remaining": INVENTORY[pid]["stock"],
        "asm_label": "DISPENSE",
        "message": f"✅ Enjoy your {prize['name']}! Gate open."
    }

@app.get("/user/{user_id}")
def get_user(user_id: int):
    """Check a user's current ledger state."""
    if user_id not in LEDGER:
        raise HTTPException(404, "User not found.")
    return {
        "user_id": user_id,
        "balance": LEDGER[user_id],
        "locker_address": f"30{(user_id-1):02X}H",
        "history": SESSION_LOG.get(user_id, [])[-10:]
    }

@app.get("/inventory")
def get_inventory():
    """Return full prize inventory (address block 3100H–31FFH)."""
    return {"prizes": INVENTORY}

@app.get("/games")
def get_games():
    """Return available game machines."""
    return {"games": GAMES}

@app.get("/audit")
def get_audit():
    """Full audit log — the 8085's transaction history."""
    return {"log": AUDIT_LOG[-50:], "total_events": len(AUDIT_LOG)}

@app.get("/ledger")
def get_full_ledger():
    """View entire RAM ledger (all users)."""
    return {
        "ledger": {
            f"30{(uid-1):02X}H": {"user_id": uid, "balance": bal}
            for uid, bal in LEDGER.items()
        },
        "total_users": len(LEDGER)
    }

@app.post("/reset")
def reset_system():
    """Hard reset — clears RAM (like power cycling the 8085)."""
    LEDGER.clear()
    SESSION_LOCK.clear()
    SESSION_LOG.clear()
    AUDIT_LOG.clear()
    # Restore inventory
    for pid in INVENTORY:
        INVENTORY[pid]["stock"] = [10, 5, 3, 2, 1][pid - 1]
    return {"message": "System reset. RAM cleared. Inventory restored."}
