// R07 — Amount Spike vs User Behavior
// Detects sudden large transactions relative to user's average

module.exports = function R07_amountSpike(tx, history) {
  const { avgSpend } = history;

  // Need at least 3 past transactions to establish a baseline
  if (avgSpend.count < 3) {
    return { score: 0, detail: 'Not enough history to detect amount spike (need 3+ transactions)' };
  }

  const avg = avgSpend.sum / avgSpend.count;
  const ratio = tx.amount / avg;

  if (ratio > 4) {
    return {
      score: 20,
      detail: `₹${tx.amount.toLocaleString('en-IN')} is ${ratio.toFixed(1)}x the avg ₹${Math.round(avg).toLocaleString('en-IN')} — extreme spike`,
    };
  }

  if (ratio > 2) {
    return {
      score: 10,
      detail: `₹${tx.amount.toLocaleString('en-IN')} is ${ratio.toFixed(1)}x the avg ₹${Math.round(avg).toLocaleString('en-IN')} — moderate spike`,
    };
  }

  return {
    score: 0,
    detail: `₹${tx.amount.toLocaleString('en-IN')} is ${ratio.toFixed(1)}x avg — within normal range`,
  };
};
