const r01 = require('./rules/R01_amountTier');
const r02 = require('./rules/R02_newMerchant');
const r03 = require('./rules/R03_velocity');
const r04 = require('./rules/R04_unusualHour');
const r05 = require('./rules/R05_deviceTrust');
const r06 = require('./rules/R06_locationAnomaly');
const r07 = require('./rules/R07_amountSpike');
const r08 = require('./rules/R08_repeatedAmount');
const r09 = require('./rules/R09_blacklist');
const r10 = require('./rules/R10_merchantBurst');

const RULES_META = [
  { id: 'R01', name: 'Transaction Amount Risk',   reason: 'HIGH_AMOUNT',       maxScore: 30 },
  { id: 'R02', name: 'New Merchant Risk',          reason: 'NEW_MERCHANT',      maxScore: 20 },
  { id: 'R03', name: 'Velocity (5-min window)',    reason: 'HIGH_VELOCITY',     maxScore: 35 },
  { id: 'R04', name: 'Unusual Hour',               reason: 'UNUSUAL_HOUR',      maxScore: 15 },
  { id: 'R05', name: 'Device Trust',               reason: 'NEW_DEVICE',        maxScore: 25 },
  { id: 'R06', name: 'Location Anomaly',           reason: 'LOCATION_ANOMALY',  maxScore: 20 },
  { id: 'R07', name: 'Amount Spike vs History',    reason: 'AMOUNT_SPIKE',      maxScore: 20 },
  { id: 'R08', name: 'Repeated Same Amount',       reason: 'REPEATED_PATTERN',  maxScore: 20 },
  { id: 'R09', name: 'Merchant Blacklist',         reason: 'BLACKLISTED_PAYEE', maxScore: 50 },
  { id: 'R10', name: 'Rapid New Merchant Burst',   reason: 'MERCHANT_BURST',    maxScore: 20 },
];

const RULE_RUNNERS = [r01, r02, r03, r04, r05, r06, r07, r08, r09, r10];

function evaluateFraud(tx, history) {
  const results = [];

  RULE_RUNNERS.forEach((runner, i) => {
    const meta = RULES_META[i];
    const result = runner(tx, history);
    if (result && result.score > 0) {
      results.push({ rule: meta, score: result.score, detail: result.detail });
    }
  });

  const total = Math.min(100, results.reduce((sum, r) => sum + r.score, 0));

  let status = 'SAFE';
  if (total > 75) status = 'BLOCK';
  else if (total > 50) status = 'HIGH_RISK';
  else if (total > 25) status = 'SUSPICIOUS';

  return { total, status, results };
}

module.exports = { evaluateFraud, RULES_META };
