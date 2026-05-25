// In-memory user history store
// Stores known payees, devices, transactions, location, and spend patterns per user

const userHistory = {};

function getOrInit(payerId) {
  if (!userHistory[payerId]) {
    userHistory[payerId] = {
      knownPayees: new Set(),
      knownDevices: new Set(),
      transactions: [],         // { ts, amount }
      lastLocation: null,
      lastLocationTime: null,
      avgSpend: { sum: 0, count: 0 },
      amountPattern: [],        // { ts, amt }
      newMerchantsWindow: [],   // timestamps of new-merchant txns
    };
  }
  return userHistory[payerId];
}

function updateHistory(tx, hist) {
  const now = new Date(tx.timestamp).getTime();
  const WIN5 = 5 * 60 * 1000;

  hist.transactions.push({ ts: now, amount: tx.amount });

  if (tx.payee_id && !hist.knownPayees.has(tx.payee_id)) {
    hist.newMerchantsWindow.push(now);
  }

  hist.knownPayees.add(tx.payee_id);
  hist.knownDevices.add(tx.device_id);

  if (tx.location && tx.location !== 'Unknown') {
    hist.lastLocation = tx.location;
    hist.lastLocationTime = now;
  }

  hist.avgSpend.sum += tx.amount;
  hist.avgSpend.count += 1;

  hist.amountPattern.push({ ts: now, amt: tx.amount });

  // Clean up stale window entries
  hist.newMerchantsWindow = hist.newMerchantsWindow.filter(t => now - t < WIN5);
  hist.amountPattern = hist.amountPattern.filter(a => now - a.ts < 10 * 60 * 1000);
  // Keep only last 200 transactions for performance
  if (hist.transactions.length > 200) hist.transactions = hist.transactions.slice(-200);
}

module.exports = { userHistory, getOrInit, updateHistory };
