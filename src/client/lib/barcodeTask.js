// Barcode-Nachschlagen als Outbox-Aufgabe (kind "task:barcode"). Offline gemerkt, bei Netz nachgeschlagen.
// Ergebnis geht NICHT ins Log: es liegt bereit und wird im Scanner bestätigt.
import { lookupBarcode } from "./barcode.js";
import { registerOutboxTask, outboxEntries, runOrQueueTask } from "./cloudOutbox.js";
import { getUid } from "./db/firestore/core.js";

const READY_KEY = "fuel:barcode-ready:v1";

function readReady() {
  try {
    const list = JSON.parse(localStorage.getItem(READY_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}
function writeReady(list) {
  try { localStorage.setItem(READY_KEY, JSON.stringify(list)); } catch { /* voll: Ergebnis geht verloren */ }
}

registerOutboxTask("barcode", {
  run: ({ code }) => lookupBarcode(code),
  apply: (meal, { date, code }) => {
    writeReady([...readReady(), { id: crypto.randomUUID(), date, code, meal }]);
  },
});

/** Suche für Barcode `code`: online direkt, offline gemerkt (wirft TaskQueuedError). */
export function lookupBarcodeTask(code, date) {
  return runOrQueueTask("barcode", { code, date }, () => lookupBarcode(code));
}

/** Wartende (noch nicht nachgeschlagene) Barcodes für ein Datum. */
export function pendingBarcodes(date) {
  return outboxEntries(getUid())
    .filter(e => e.kind === "task:barcode" && e.command?.date === date)
    .map(e => ({ id: e.id, code: e.command.code }));
}

/** Nachgeschlagene, noch nicht bestätigte Produkte für ein Datum. */
export function readyBarcodes(date) {
  return readReady().filter(r => r.date === date);
}

export function takeReadyBarcode(id) {
  writeReady(readReady().filter(r => r.id !== id));
}
