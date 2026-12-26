// Barcode-Nachschlagen als Outbox-Aufgabe (kind "task:barcode"). Offline gemerkt, bei Netz nachgeschlagen.
// Ergebnis geht NICHT ins Log: es liegt bereit und wird im Scanner bestätigt.
// Die Outbox (Firestore) gibt es nur im Cloud-Build; im lokalen Coach-Build läuft die Suche direkt und nichts
// von Firebase wird geladen (daher dynamische Importe hinter dem Cloud-Schalter).
import { lookupBarcode } from "./barcode.js";

const cloud = import.meta.env.VITE_APP_MODE === "client";
const OUTBOX_PREFIX = "fuel:outbox:v1:";
const READY_KEY = "fuel:barcode-ready:v1";
export const OUTBOX_CHANGED = "fuel:outbox-changed";

const outbox = () => import("./cloudOutbox.js");

function readReady() {
  try {
    const list = JSON.parse(localStorage.getItem(READY_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}
function writeReady(list) {
  try { localStorage.setItem(READY_KEY, JSON.stringify(list)); } catch { /* voll: Ergebnis geht verloren */ }
}

// Registriert den Handler bei der Outbox. Die Outbox ruft das beim Flush selbst auf (auch wenn der Scanner nie
// geöffnet wurde), ein früher Aufruf hier schadet nicht.
export async function registerBarcodeTask() {
  if (!cloud) return;
  const { registerOutboxTask } = await outbox();
  registerOutboxTask("barcode", {
    run: ({ code }) => lookupBarcode(code),
    apply: (meal, { date, code }) => {
      writeReady([...readReady(), { id: crypto.randomUUID(), date, code, meal }]);
    },
  });
}
registerBarcodeTask().catch(() => {});

export const isQueuedError = (e) => e?.name === "TaskQueuedError";

/** Suche für Barcode `code`: online direkt, offline gemerkt (wirft dann einen TaskQueuedError). */
export async function lookupBarcodeTask(code, date) {
  if (!cloud) return lookupBarcode(code);
  const { runOrQueueTask } = await outbox();
  return runOrQueueTask("barcode", { code, date }, () => lookupBarcode(code));
}

/** Offene Outbox-Einträge jetzt abarbeiten (nur Cloud-Build). */
export async function flushBarcodes() {
  if (!cloud) return;
  await (await outbox()).flushCloudOutbox();
}

/** Wartende Barcodes für ein Datum, gelesen direkt aus dem Outbox-Speicher (ohne Firebase). Blockierte nicht. */
export function pendingBarcodes(date) {
  if (!cloud) return [];
  const result = [];
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(OUTBOX_PREFIX)) continue;
      const e = JSON.parse(localStorage.getItem(key));
      if (e?.kind === "task:barcode" && !e.blocked && e.command?.date === date) result.push({ id: e.id, code: e.command.code });
    }
  } catch { /* defekter Eintrag: ignorieren */ }
  return result;
}

/** Nachgeschlagene, noch nicht bestätigte Produkte für ein Datum. */
export function readyBarcodes(date) {
  return readReady().filter(r => r.date === date);
}

export function takeReadyBarcode(id) {
  writeReady(readReady().filter(r => r.id !== id));
}
