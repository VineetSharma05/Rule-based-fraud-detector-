// R05 — Device Trust
// New devices are riskier; new device + new merchant = account takeover signal

module.exports = function R05_deviceTrust(tx, history) {
  const isNewDevice = !history.knownDevices.has(tx.device_id);
  const isNewMerchant = !history.knownPayees.has(tx.payee_id);

  if (!isNewDevice) {
    return { score: 0, detail: `Device "${tx.device_id}" is known and trusted` };
  }

  if (isNewMerchant) {
    return {
      score: 25,
      detail: `New device "${tx.device_id}" + new merchant "${tx.payee_id}" — account takeover signal`,
    };
  }

  return {
    score: 10,
    detail: `New device "${tx.device_id}" seen for first time`,
  };
};
