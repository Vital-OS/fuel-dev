import { getUid } from "./db/firestore/core.js";
import { saveNotes } from "./db/firestore/notes.js";
import { getMicrosCatalog, saveMicrosCatalog } from "./db/firestore/nutrition.js";
import { mutateCloudLog, mutateCloudCatalog } from "./cloudMutations.js";
import { changeLog } from "./cloudLogState.js";
import { applyCatalogOp, mergeMicros, isLogKind, streamOf, projectCatalogItems, projectNotesContent } from "./cloudOutboxOps.js";

const PREFIX = "fuel:outbox:v1:";
export const OUTBOX_EVENT = "fuel:outbox-changed";
const notify = entry => window.dispatchEvent(Object.assign(new Event(OUTBOX_EVENT), { entry }));
const keyFor = (uid, id) => `${PREFIX}${uid}:${id}`;
const transient = e => ["unavailable", "deadline-exceeded", "aborted"].includes(String(e.code || "").replace("firestore/", ""));

// Aufgaben (kind "task:<name>"), z. B. KI oder Barcode: run() erzeugt das Ergebnis online, apply() übernimmt es direkt.
const aiHandlers = new Map();
export function registerOutboxTask(name, handler) { aiHandlers.set(name, handler); }
// Handler-Module werden erst beim Bedarf geladen, damit offline gemerkte Aufgaben nach einem App-Neustart laufen,
// auch wenn der zugehörige Tab (Scanner, Küche) noch nicht geöffnet wurde.
const TASK_LOADERS = {
  barcode: () => import("./barcodeTask.js").then(m => m.registerBarcodeTask()),
  "pantry-text": () => import("./kitchenAi.js"),
};

export class TaskQueuedError extends Error {
  constructor(name) {
    super("Offline: KI-Anfrage gemerkt. Sie läuft automatisch, sobald du wieder online bist.");
    this.name = "TaskQueuedError";
    this.queued = name;
  }
}

/** Online direkt ausführen; offline als Outbox-Eintrag merken (läuft beim Netz-Flush) und TaskQueuedError werfen. */
export async function runOrQueueTask(name, args, run) {
  if (navigator.onLine) return run();
  save({ uid: getUid(), id: crypto.randomUUID(), kind: `task:${name}`, date: null, command: args,
    createdAt: performance.timeOrigin + performance.now() });
  throw new TaskQueuedError(name);
}

export function outboxEntries(uid) {
  if (!uid) return [];
  const prefix = `${PREFIX}${uid}:`;
  return Object.keys(localStorage).filter(k => k.startsWith(prefix)).map(k => JSON.parse(localStorage.getItem(k)))
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

// One key per command prevents tabs overwriting each other's queued work.
// Storage errors propagate: never acknowledge an unpersisted command.
function save(entry) {
  localStorage.setItem(keyFor(entry.uid, entry.id), JSON.stringify(entry));
  notify(entry);
}

// Führt einen Eintrag je Art aus. Alles außer den Tageslogs ist von Natur aus idempotent (Upsert/Delete per ID,
// Notiz setzen, Mikros per Name mergen) und braucht daher keine Operations-Quittung.
// Zyklus mit db/firestore/* (importiert selbst die Outbox) ist unkritisch: beide Seiten nutzen die Importe nur zur Aufrufzeit.
async function run(entry) {
  if (isLogKind(entry.kind)) return mutateCloudLog(entry.kind, entry.date, { ...entry.command, operation_id: entry.id });
  if (entry.kind.startsWith("catalog:")) return mutateCloudCatalog(entry.kind.slice("catalog:".length), items => applyCatalogOp(items, entry.command));
  if (entry.kind === "notes") {
    return saveNotes(entry.date, entry.command.content);
  }
  if (entry.kind === "micros") {
    return saveMicrosCatalog(mergeMicros(await getMicrosCatalog(), entry.command.items));
  }
  if (entry.kind.startsWith("task:")) {
    const name = entry.kind.slice(5);
    if (!aiHandlers.has(name)) await TASK_LOADERS[name]?.();
    const handler = aiHandlers.get(name);
    if (!handler) throw Object.assign(new Error(`Outbox-Aufgabe ohne Handler: ${entry.kind}`), { code: "unavailable" }); // bleibt offen statt blockiert
    await handler.apply(await handler.run(entry.command), entry.command);
    return;
  }
  throw new Error(`Unbekannte Outbox-Art: ${entry.kind}`);
}

async function execute(entry) {
  if (getUid() !== entry.uid) throw new Error("Konto hat gewechselt; ausstehende Änderung bleibt beim ursprünglichen Konto.");
  try {
    const data = await run(entry);
    localStorage.removeItem(keyFor(entry.uid, entry.id));
    notify(entry);
    return { ok: true, data };
  } catch (error) {
    save({ ...entry, error: error.message, blocked: !transient(error) });
    throw error;
  }
}

async function locked(uid, work) {
  if (navigator.locks) return navigator.locks.request(`fuel-outbox:${uid}`, work);
  return work(); // Firestore receipts also deduplicate parallel replay.
}

export async function submitCloudLog(kind, date, command, { background = false } = {}) {
  const uid = getUid();
  const entry = { uid, id: crypto.randomUUID(), kind, date, command,
    targetMeal: command.source_meal ? { ...command.source_meal, ...command.meal, id: command.move_id } : null,
    createdAt: performance.timeOrigin + performance.now() };
  save(entry);
  if (!navigator.onLine) return { ok: true, queued: true };
  if (background) {
    // Acknowledge durable local storage immediately, then drain in intent order.
    // Errors remain on the persisted entry and are surfaced by StorageStatus.
    void flushCloudOutbox().catch(() => {});
    return { ok: true, queued: true };
  }
  return locked(uid, async () => {
    // Preserve intent order: a failed earlier edit must not be overtaken.
    const earlier = outboxEntries(uid).find(e => e.id !== entry.id && streamOf(e) === streamOf(entry));
    if (earlier) return { ok: true, queued: true };
    try { return await execute(entry); }
    catch (error) {
      if (transient(error)) return { ok: true, queued: true };
      throw error;
    }
  });
}

export async function flushCloudOutbox() {
  const uid = getUid();
  return locked(uid, async () => {
    // Ein fehlgeschlagener Eintrag hält nur seinen eigenen Strom an (Logs: globale Reihenfolge wie bisher);
    // andere Ströme (Katalog, Notizen, Mikros) laufen weiter. Der erste Fehler wird am Ende geworfen.
    const failed = new Set();
    let firstError;
    for (const entry of outboxEntries(uid)) {
      if (!navigator.onLine || getUid() !== uid) break;
      if (failed.has(streamOf(entry))) continue;
      try { await execute(entry); }
      catch (error) { failed.add(streamOf(entry)); firstError ||= error; }
    }
    if (firstError) throw firstError;
  });
}

export function discardCloudOperation(id) {
  const entry = outboxEntries(getUid()).find(entry => entry.id === id);
  localStorage.removeItem(keyFor(getUid(), id));
  notify(entry);
}

export function projectCloudLog(kind, date, data) {
  let projected = { ...data };
  for (const entry of outboxEntries(getUid())) {
    if (entry.kind !== kind || entry.blocked) continue;
    const c = entry.command;
    try {
      if (entry.date === date) {
        projected = changeLog(kind, projected, c);
        if (c.new_date && c.new_date !== date) projected.meals = projected.meals.filter(m => m.id !== c.meal_id);
      } else if (c.new_date === date && entry.targetMeal) {
        projected = changeLog(kind, projected, { meal: entry.targetMeal });
      }
    } catch { /* A conflict is shown on replay; do not invent a successful edit. */ }
  }
  return projected;
}

// Lese-Sichten mit noch nicht bestätigten Offline-Änderungen (vgl. projectCloudLog).
export const projectCloudCatalog = (kind, items) => projectCatalogItems(kind, items, outboxEntries(getUid()));
export const projectCloudNotes = (date, content) => projectNotesContent(content, date, outboxEntries(getUid()));
export const hasPendingFor = (kind, date) => outboxEntries(getUid()).some(e => e.kind === kind && (date === undefined || e.date === date));
