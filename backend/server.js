const express = require('express');
const cors = require('cors');
const { evaluateFraud } = require('./fraudEngine');
const { getOrInit, updateHistory } = require('./historyStore');

const app = express();
app.use(cors());
app.use(express.json());

// POST /api/evaluate — single transaction
app.post('/api/evaluate', (req, res) => {
  const tx = req.body;

  if (!tx.payer_id || !tx.payee_id || tx.amount == null) {
    return res.status(400).json({ error: 'Missing required fields: payer_id, payee_id, amount' });
  }

  tx.amount = parseFloat(tx.amount);
  tx.timestamp = tx.timestamp || new Date().toISOString();
  tx.device_id = tx.device_id || 'D_unknown';
  tx.location = tx.location || 'Unknown';

  const history = getOrInit(tx.payer_id);
  const result = evaluateFraud(tx, history);
  updateHistory(tx, history);

  return res.json({
    payer_id: tx.payer_id,
    payee_id: tx.payee_id,
    amount: tx.amount,
    timestamp: tx.timestamp,
    risk_score: result.total,
    status: result.status,
    reasons: result.results.map(r => r.rule.reason),
    rules_detail: result.results.map(r => ({
      rule_id: r.rule.id,
      rule_name: r.rule.name,
      score: r.score,
      reason_code: r.rule.reason,
      detail: r.detail,
    })),
  });
});

// POST /api/evaluate/batch — array of transactions
app.post('/api/evaluate/batch', (req, res) => {
  const txns = req.body;
  if (!Array.isArray(txns)) {
    return res.status(400).json({ error: 'Request body must be a JSON array' });
  }

  const results = txns.map(tx => {
    tx.amount = parseFloat(tx.amount) || 0;
    tx.timestamp = tx.timestamp || new Date().toISOString();
    tx.device_id = tx.device_id || 'D_unknown';
    tx.location = tx.location || 'Unknown';
    tx.payer_id = tx.payer_id || 'U_anon';
    tx.payee_id = tx.payee_id || 'unknown';

    const history = getOrInit(tx.payer_id);
    const result = evaluateFraud(tx, history);
    updateHistory(tx, history);

    return {
      payer_id: tx.payer_id,
      payee_id: tx.payee_id,
      amount: tx.amount,
      timestamp: tx.timestamp,
      risk_score: result.total,
      status: result.status,
      reasons: result.results.map(r => r.rule.reason),
      rules_detail: result.results.map(r => ({
        rule_id: r.rule.id,
        rule_name: r.rule.name,
        score: r.score,
        reason_code: r.rule.reason,
        detail: r.detail,
      })),
    };
  });

  return res.json(results);
});

// GET /api/rules — list all rules
app.get('/api/rules', (req, res) => {
  const { RULES_META } = require('./fraudEngine');
  res.json(RULES_META);
});

// GET /api/history/:payerId — get user history
app.get('/api/history/:payerId', (req, res) => {
  const { userHistory } = require('./historyStore');
  const hist = userHistory[req.params.payerId];
  if (!hist) return res.json({ message: 'No history found for this user' });
  res.json({
    payer_id: req.params.payerId,
    known_payees: [...hist.knownPayees],
    known_devices: [...hist.knownDevices],
    transaction_count: hist.transactions.length,
    avg_spend: hist.avgSpend.count > 0 ? Math.round(hist.avgSpend.sum / hist.avgSpend.count) : 0,
    last_location: hist.lastLocation,
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Fraud Detector API is running' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🛡️  Fraud Detector Backend running on http://localhost:${PORT}`);
  console.log(`   POST /api/evaluate       — single transaction`);
  console.log(`   POST /api/evaluate/batch — batch transactions`);
  console.log(`   GET  /api/rules          — list all rules`);
  console.log(`   GET  /api/history/:id    — user history\n`);
});
