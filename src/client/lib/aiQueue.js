// Offline-Warteschlange für Text-KI-Anfragen. Offline wird die Anfrage (nur Text/JSON-Args) gemerkt;
// sobald wieder Netz da ist, läuft sie automatisch und das Ergebnis wird direkt übernommen (Applier).
// Bilder bleiben außerhalb (Binärdaten; eigene Foto-Warteliste in scanQueue.js).
const KEY = "fuel:ai-queue:v1";
const runners = new Map();
const appliers = new Map();

export class AiQueuedError extends Error {
  constructor(name) {
    super("Offline: KI-Anfrage gemerkt. Sie läuft automatisch, sobald du wieder online bist.");
    this.name = "AiQueuedError";
    this.queued = name;
  }
}

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter(e => e?.id && e?.name) : [];
  } catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* voll/gesperrt: Anfrage geht verloren */ }
}

export function registerAiRunner(name, fn) { runners.set(name, fn); }
export function registerAiApplier(name, fn) { appliers.set(name, fn); }

/** Führt `run` online aus; offline wird die Anfrage gemerkt und AiQueuedError geworfen. */
export async function runOrQueueAi(name, args, run) {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    write([...read(), { id: crypto.randomUUID(), name, args, createdAt: new Date().toISOString() }]);
    throw new AiQueuedError(name);
  }
  return run();
}

export function listQueuedAi() { return read(); }

let flushing = false;
/** Arbeitet die Warteschlange ab (nur online). Erfolg → Applier, dann entfernen. */
export async function flushAiQueue() {
  if (flushing || typeof navigator === "undefined" || !navigator.onLine) return;
  flushing = true;
  try {
    for (const entry of read()) {
      const runner = runners.get(entry.name);
      if (!runner) continue;
      try {
        const result = await runner(entry.args);
        await appliers.get(entry.name)?.(result, entry.args);
        write(read().filter(e => e.id !== entry.id));
      } catch (e) {
        if (!navigator.onLine) break; // Netz wieder weg: später erneut
        // Dauerhafter Fehler (z. B. ungültige KI-Antwort): Eintrag verwerfen, damit die Queue nicht hängt.
        console.warn("[ai-queue] Anfrage verworfen:", entry.name, e);
        write(read().filter(x => x.id !== entry.id));
      }
    }
  } finally { flushing = false; }
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => { flushAiQueue(); });
  setTimeout(() => { flushAiQueue(); }, 0);
}
