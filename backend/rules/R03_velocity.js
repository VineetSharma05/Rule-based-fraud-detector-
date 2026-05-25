// R03 — High Transaction Velocity
// Many transactions in a short window is a bot/fraud signal

const WINDOW_MS = 5 * 60 * 1000; // 5 minutes

module.exports = function R03_velocity(tx, history) {
  const now = new Date(tx.timestamp).getTime();
  const recent = history.transactions.filter(t => now - t.ts < WINDOW_MS);
  const count = recent.length + 1; // include current

  let score = 0;
  let detail = '';

  if (count > 10) {
    score = 35;
    detail = `${count} transactions in last 5 minutes (extreme burst)`;
  } else if (count >= 7) {
    score = 20;
    detail = `${count} transactions in last 5 minutes (high burst)`;
  } else if (count >= 4) {
    score = 10;
    detail = `${count} transactions in last 5 minutes (moderate burst)`;
  } else {
    detail = `${count} transaction(s) in last 5 minutes — normal velocity`;
  }

  return { score, detail };
};
