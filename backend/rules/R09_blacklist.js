// R09 — Merchant Blacklist
// Hardcoded list of known fraudulent merchants — instant escalation

const BLACKLISTED_MERCHANTS = new Set([
  'fraud_merchant',
  'scam_wallet',
  'blocked_upi',
  'test_fraud',
  'phishing_pay',
  'fake_store',
  'ponzi_pay',
  'laundering_co',
]);

module.exports = function R09_blacklist(tx, history) {
  const payeeNorm = (tx.payee_id || '').toLowerCase().trim();

  if (BLACKLISTED_MERCHANTS.has(payeeNorm)) {
    return {
      score: 50,
      detail: `Merchant "${tx.payee_id}" is on the fraud blacklist`,
    };
  }

  return { score: 0, detail: `"${tx.payee_id}" is not blacklisted` };
};
