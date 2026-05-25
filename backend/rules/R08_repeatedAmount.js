// R08 — Repeated Same Amount Pattern
// Bots retry exact same amounts — detect duplicate amounts in short window

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

module.exports = function R08_repeatedAmount(tx, history) {
  const now = new Date(tx.timestamp).getTime();
  const matches = history.amountPattern.filter(
    a => now - a.ts < WINDOW_MS && a.amt === tx.amount
  );

  if (matches.length >= 2) {
    return {
      score: 20,
      detail: `₹${tx.amount.toLocaleString('en-IN')} repeated ${matches.length + 1} times in 10 minutes — bot pattern`,
    };
  }

  if (matches.length === 1) {
    return {
      score: 10,
      detail: `₹${tx.amount.toLocaleString('en-IN')} repeated twice in 10 minutes`,
    };
  }

  return { score: 0, detail: `No repeated amount pattern detected` };
};
