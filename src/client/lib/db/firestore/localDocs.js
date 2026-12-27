// Töpfe und Küche über die lokale coach-api (Weiche, siehe lib/localBridge.js), mit Spiegelung nach Firestore.
// Läuft die Weiche lokal, geht jede Änderung zuerst an /api/fuel/docs/<sammlung> und danach im Hintergrund über den
// normalen Firestore-Pfad (offline: persistenter Cache + später Nachschicken). Der Server spiegelt ebenfalls.
import { viaLocal } from "../../localBridge.js";

export async function localList(coll) {
  const r = await viaLocal("GET", `/docs/${coll}`);
  return r.used ? { used: true, items: r.value.items || [] } : { used: false };
}

export async function localPut(coll, id, data) {
  const { id: _drop, ...rest } = data;
  const r = await viaLocal("PUT", `/docs/${coll}/${encodeURIComponent(id)}`, rest);
  return r.used;
}

export async function localDelete(coll, id) {
  const r = await viaLocal("DELETE", `/docs/${coll}/${encodeURIComponent(id)}`);
  return r.used;
}

// Hintergrund-Spiegel: Fehler blockieren die lokale Antwort nicht.
export function mirror(label, fn) {
  Promise.resolve().then(fn).catch((err) => console.warn(`Firestore-Spiegel (${label}) fehlgeschlagen:`, err));
}
