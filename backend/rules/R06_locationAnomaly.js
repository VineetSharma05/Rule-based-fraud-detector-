// R06 — Location Anomaly (Smart Geo Shift)
// Detects impossible travel by comparing distance vs time elapsed

const CITY_COORDS = {
  bangalore:  { lat: 12.97, lng: 77.59 },
  bengaluru:  { lat: 12.97, lng: 77.59 },
  delhi:      { lat: 28.61, lng: 77.21 },
  'new delhi':{ lat: 28.61, lng: 77.21 },
  mumbai:     { lat: 19.08, lng: 72.88 },
  hyderabad:  { lat: 17.38, lng: 78.49 },
  chennai:    { lat: 13.08, lng: 80.27 },
  kolkata:    { lat: 22.57, lng: 88.36 },
  pune:       { lat: 18.52, lng: 73.86 },
  ahmedabad:  { lat: 23.03, lng: 72.59 },
  jaipur:     { lat: 26.91, lng: 75.79 },
  lucknow:    { lat: 26.85, lng: 80.95 },
  surat:      { lat: 21.17, lng: 72.83 },
  kochi:      { lat: 9.93,  lng: 76.27 },
  chandigarh: { lat: 30.73, lng: 76.78 },
};

function haversineKm(cityA, cityB) {
  const a = CITY_COORDS[cityA.toLowerCase()];
  const b = CITY_COORDS[cityB.toLowerCase()];
  if (!a || !b) {
    // Unknown city — if same string, 0 distance; else assume far
    return cityA.toLowerCase() === cityB.toLowerCase() ? 0 : 800;
  }
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

module.exports = function R06_locationAnomaly(tx, history) {
  if (!history.lastLocation || !history.lastLocationTime) {
    return { score: 0, detail: 'No previous location data to compare' };
  }

  const now = new Date(tx.timestamp).getTime();
  const hoursElapsed = (now - history.lastLocationTime) / 3600000;
  const distKm = haversineKm(history.lastLocation, tx.location || '');

  // Same city — no risk
  if (distKm < 50) {
    return { score: 0, detail: `Same city (${tx.location}) — no location anomaly` };
  }

  // Speed needed to make this trip
  const speedKph = distKm / Math.max(hoursElapsed, 0.01);

  // Impossible travel: faster than a commercial flight
  if (speedKph > 900) {
    return {
      score: 20,
      detail: `Impossible travel: ${history.lastLocation} → ${tx.location} in ${hoursElapsed.toFixed(1)}h (≈${Math.round(distKm)}km, ${Math.round(speedKph)}km/h)`,
    };
  }

  // Suspicious: faster than driving non-stop but not impossible
  if (speedKph > 200 || (distKm > 300 && hoursElapsed < 3)) {
    return {
      score: 10,
      detail: `Fast city change: ${history.lastLocation} → ${tx.location} in ${hoursElapsed.toFixed(1)}h (≈${Math.round(distKm)}km)`,
    };
  }

  // New city but plausible travel (less than 24 hours)
  if (hoursElapsed < 24) {
    return {
      score: 5,
      detail: `New city within 24h: ${history.lastLocation} → ${tx.location} (≈${Math.round(distKm)}km in ${hoursElapsed.toFixed(1)}h)`,
    };
  }

  return {
    score: 0,
    detail: `City change after ${Math.round(hoursElapsed)}h — normal travel`,
  };
};
