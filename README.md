# 🛡️ UPI Fraud Detector — Fintech Hackathon Project

A real-time UPI transaction fraud detection system with a **10-rule scoring engine**, Express backend, and React dashboard.

---

## 📁 Project Structure

```
fraud-detector/
├── backend/
│   ├── server.js          ← Express API server
│   ├── fraudEngine.js     ← Aggregates all 10 rules
│   ├── historyStore.js    ← In-memory user history (Map)
│   ├── rules/
│   │   ├── R01_amountTier.js
│   │   ├── R02_newMerchant.js
│   │   ├── R03_velocity.js
│   │   ├── R04_unusualHour.js
│   │   ├── R05_deviceTrust.js
│   │   ├── R06_locationAnomaly.js
│   │   ├── R07_amountSpike.js
│   │   ├── R08_repeatedAmount.js
│   │   ├── R09_blacklist.js
│   │   └── R10_merchantBurst.js
│   ├── data/
│   │   └── sample_transactions.json
│   └── package.json
└── frontend/
    ├── public/index.html
    ├── src/
    │   ├── App.js         ← Full dashboard (4 tabs)
    │   ├── App.css
    │   ├── index.js
    │   └── index.css
    └── package.json
```

---

## 🚀 Setup & Running (Step by Step)

You need **Node.js** installed. Download from https://nodejs.org if you don't have it.
Check with: `node --version`

### Terminal 1 — Start the Backend

```bash
cd fraud-detector/backend
npm install
npm run dev
```

Backend runs at: **http://localhost:5000**

### Terminal 2 — Start the Frontend

```bash
cd fraud-detector/frontend
npm install
npm start
```

Frontend opens at: **http://localhost:3000**

That's it! Both must be running at the same time.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/evaluate` | Evaluate a single transaction |
| `POST` | `/api/evaluate/batch` | Evaluate a JSON array of transactions |
| `GET` | `/api/rules` | List all active rules |
| `GET` | `/api/history/:payerId` | Get user history summary |
| `GET` | `/api/health` | Health check |

### Sample Request

```bash
curl -X POST http://localhost:5000/api/evaluate \
  -H "Content-Type: application/json" \
  -d '{
    "payer_id": "U1001",
    "payee_id": "merchant_new",
    "amount": 18000,
    "timestamp": "2026-06-10T02:30:00",
    "location": "Delhi",
    "device_id": "D_unknown_99"
  }'
```

### Sample Response

```json
{
  "payer_id": "U1001",
  "payee_id": "merchant_new",
  "amount": 18000,
  "risk_score": 70,
  "status": "HIGH_RISK",
  "reasons": ["HIGH_AMOUNT", "NEW_MERCHANT", "UNUSUAL_HOUR", "NEW_DEVICE"],
  "rules_detail": [
    { "rule_id": "R01", "rule_name": "Transaction Amount Risk", "score": 20, "reason_code": "HIGH_AMOUNT", "detail": "₹18,000 exceeds ₹10,000 threshold" },
    ...
  ]
}
```

---

## 📏 The 10 Rules

| Rule | Name | Max Score | Key Logic |
|------|------|-----------|-----------|
| R01 | Transaction Amount | +30 | Tiered: >5k, >10k, >25k |
| R02 | New Merchant | +20 | First-time payee, amplified if high amount |
| R03 | Velocity | +35 | Count txns in last 5 minutes |
| R04 | Unusual Hour | +15 | 11PM–1AM: +5 \| 1AM–5AM: +15 |
| R05 | Device Trust | +25 | New device, worse if also new merchant |
| R06 | Location Anomaly | +20 | Impossible travel speed using Haversine formula |
| R07 | Amount Spike | +20 | Vs user's own average (needs 3+ txns baseline) |
| R08 | Repeated Amount | +20 | Same amount repeated in 10-min window |
| R09 | Merchant Blacklist | +50 | Hardcoded fraud merchant list |
| R10 | Merchant Burst | +20 | Multiple new merchants in 5-min window |

**Total score is capped at 100.**

### Score → Status

| Score | Status |
|-------|--------|
| 0–25 | ✅ SAFE |
| 26–50 | 🟡 SUSPICIOUS |
| 51–75 | 🟠 HIGH_RISK |
| 76–100 | 🔴 BLOCK |

---

## 🧪 Test with Sample Data

```bash
curl -X POST http://localhost:5000/api/evaluate/batch \
  -H "Content-Type: application/json" \
  -d @backend/data/sample_transactions.json
```

---

## 💡 If a Judge Asks "Why Rules Not ML?"

> "For a hackathon MVP, rule-based systems provide full explainability, deterministic behavior, and low latency with zero training data required. In production, this would be extended with anomaly detection models trained on historical fraud labels — but rules give us interpretable reason codes that are essential for compliance and dispute resolution."

---

## 🛠️ Tech Stack

- **Backend**: Node.js + Express (no database — in-memory store for velocity checks)
- **Frontend**: React + Chart.js
- **Language**: JavaScript (Plain, no TypeScript needed)
