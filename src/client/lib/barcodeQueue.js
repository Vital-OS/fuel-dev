// Offline-Warteschlange für Barcode-Suchen: nur die Nummer wird gemerkt, Produktdaten kommen beim Nachholen.
// Ergebnisse werden nie automatisch ins Log geschrieben — der Nutzer bestätigt sie wie jede Barcode-Suche.
const KEY = "fuel:barcode-queue:v1";

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter(e => e && e.id && e.barcode && e.date) : [];
  } catch { return []; }
}

function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* Speicher voll/gesperrt: Eintrag geht verloren, Nutzer sieht es nicht — akzeptabel für eine Nummer. */ }
}

export function listBarcodeQueue(date) {
  return read().filter(e => !date || e.date === date);
}

export function enqueueBarcode(barcode, date) {
  const list = read();
  if (list.some(e => e.barcode === barcode && e.date === date)) return list;
  const next = [...list, { id: crypto.randomUUID(), barcode, date, createdAt: new Date().toISOString() }];
  write(next);
  return next;
}

export function removeBarcodeQueued(id) {
  const next = read().filter(e => e.id !== id);
  write(next);
  return next;
}
