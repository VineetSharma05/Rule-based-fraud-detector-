// R02 — New Merchant Risk
// First-time payees are riskier, especially with high amounts

module.exports = function R02_newMerchant(tx, history) {
  const isNew = !history.knownPayees.has(tx.payee_id);

  if (!isNew) return { score: 0, detail: `${tx.payee_id} is a known merchant` };

  if (tx.amount > 10000) {
    return {
      score: 20,
      detail: `First-time merchant "${tx.payee_id}" with high amount ₹${tx.amount.toLocaleString('en-IN')}`,
    };
  }

  return {
    score: 10,
    detail: `First-time merchant "${tx.payee_id}"`,
  };
};
