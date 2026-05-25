// R01 — Transaction Amount Risk
// High-value transactions are riskier

module.exports = function R01_amountTier(tx, history) {
  const { amount } = tx;
  let score = 0;
  let detail = '';

  if (amount > 25000) {
    score = 30;
    detail = `₹${amount.toLocaleString('en-IN')} exceeds ₹25,000 threshold`;
  } else if (amount > 10000) {
    score = 20;
    detail = `₹${amount.toLocaleString('en-IN')} exceeds ₹10,000 threshold`;
  } else if (amount > 5000) {
    score = 10;
    detail = `₹${amount.toLocaleString('en-IN')} exceeds ₹5,000 threshold`;
  } else {
    detail = `₹${amount.toLocaleString('en-IN')} is within safe range`;
  }

  return { score, detail };
};
