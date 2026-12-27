/**
 * Fuel Frame — reine Logik (kein Firebase-Import, testbar).
 *
 * Der Frame hat 5 feste Reflexionsfragen. Der aktuelle Entwurf liegt in
 * users/{uid}/meta/fuelFrame, festgehaltene Stände („Snapshots“) in
 * users/{uid}/fuel_frames/{id} — siehe docs/FUEL-FRAME.md.
 */

export const FRAME_SCHEMA_VERSION = 1;

/** Tage, nach denen die App an einen neuen Frame erinnert. */
export const FRAME_REMIND_DAYS = 28;

export const FRAME_FIELDS = [
  { key: "whereNow", label: "Wo stehe ich aktuell mit meiner Ernährung?" },
  { key: "howGotHere", label: "Wie bin ich hierher gekommen?" },
  { key: "howFeel", label: "Wie fühle ich mich dabei?" },
  { key: "whatWorking", label: "Was funktioniert?" },
  { key: "whatNotWorking", label: "Was funktioniert nicht?" },
];

const KEYS = FRAME_FIELDS.map((f) => f.key);

/** Nur die 5 Antwortfelder (getrimmt), ohne Metafelder wie updated_at. */
export function pickAnswers(source = {}) {
  const out = {};
  for (const key of KEYS) out[key] = typeof source?.[key] === "string" ? source[key].trim() : "";
  return out;
}

export function hasAnswers(source) {
  const a = pickAnswers(source);
  return KEYS.some((key) => a[key] !== "");
}

export function sameAnswers(a, b) {
  const x = pickAnswers(a);
  const y = pickAnswers(b);
  return KEYS.every((key) => x[key] === y[key]);
}

/** Schlüssel der Fragen, die sich zwischen zwei Ständen geändert haben. */
export function changedKeys(prev, next) {
  const x = pickAnswers(prev);
  const y = pickAnswers(next);
  return KEYS.filter((key) => x[key] !== y[key]);
}

/** Millisekunden aus Firestore-Timestamp, Date, ISO-String oder Zahl; sonst null. */
export function toMillis(value) {
  if (value == null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.seconds === "number") return value.seconds * 1000;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/** Zeit eines Verlaufseintrags: Client-ISO zuerst (auch offline lesbar), sonst Server-Zeit. */
export function snapshotMs(snap) {
  return toMillis(snap?.created_at_iso) ?? toMillis(snap?.created_at);
}

/** Snapshot-ID, sortierbar nach Zeit: frame_20261227T123000Z. */
export function snapshotId(date = new Date()) {
  const iso = new Date(date).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return `frame_${iso}`;
}

/** Neueste zuerst; Einträge ohne Zeit ans Ende. */
export function sortSnapshots(list = []) {
  return [...list].sort((a, b) => (snapshotMs(b) ?? -Infinity) - (snapshotMs(a) ?? -Infinity));
}

/**
 * Ist ein neuer Frame fällig?
 * - kein Snapshot: fällig, sobald der Entwurf Antworten hat (sonst erst „Starten“-Hinweis)
 * - sonst: fällig nach FRAME_REMIND_DAYS seit dem letzten Snapshot
 */
export function frameStatus({ snapshots = [], draft = null, now = Date.now() } = {}) {
  const latest = sortSnapshots(snapshots)[0];
  const lastMs = snapshotMs(latest);
  if (lastMs == null) {
    return { state: hasAnswers(draft) ? "unsaved" : "empty", daysSince: null, lastMs: null };
  }
  const daysSince = Math.floor((now - lastMs) / 86_400_000);
  if (daysSince >= FRAME_REMIND_DAYS) return { state: "due", daysSince, lastMs };
  const dirty = draft && hasAnswers(draft) && !sameAnswers(draft, latest.answers);
  return { state: dirty ? "unsaved" : "current", daysSince, lastMs };
}
