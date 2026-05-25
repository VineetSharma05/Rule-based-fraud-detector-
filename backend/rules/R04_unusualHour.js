// R04 — Unusual Hour
// Late-night transactions are more likely to be fraudulent

module.exports = function R04_unusualHour(tx, history) {
  const hour = new Date(tx.timestamp).getHours();

  // 1AM–5AM: deep night
  if (hour >= 1 && hour < 5) {
    return {
      score: 15,
      detail: `Transaction at ${String(hour).padStart(2, '0')}:xx (deep night — 1AM to 5AM)`,
    };
  }

  // 11PM–1AM: late night
  if (hour === 23 || hour === 0) {
    return {
      score: 5,
      detail: `Transaction at ${String(hour).padStart(2, '0')}:xx (late night — 11PM to 1AM)`,
    };
  }

  return {
    score: 0,
    detail: `Transaction at ${String(hour).padStart(2, '0')}:xx — normal hours`,
  };
};
