// R10 — Rapid New Merchant Burst
// User suddenly paying many unknown merchants in a short window

const WINDOW_MS = 5 * 60 * 1000; // 5 minutes

module.exports = function R10_merchantBurst(tx, history) {
  const isNewMerchant = !history.knownPayees.has(tx.payee_id);

  if (!isNewMerchant) {
    return { score: 0, detail: 'Known merchant — no burst detected' };
  }

  const now = new Date(tx.timestamp).getTime();
  const recentNewMerchants = history.newMerchantsWindow.filter(t => now - t < WINDOW_MS);
  const total = recentNewMerchants.length + 1; // include current

  if (total >= 3) {
    return {
      score: 20,
      detail: `${total} new merchants in 5 minutes — suspicious burst`,
    };
  }

  if (total === 2) {
    return {
      score: 10,
      detail: `2 new merchants in 5 minutes — moderate burst`,
    };
  }

  return { score: 0, detail: 'First new merchant in this window — within normal range' };
};
