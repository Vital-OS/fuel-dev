// Streak-System (Issue #93): aufeinanderfolgende Tage, an denen ein Tagesziel
// (Wasser / Protein / Mahlzeiten) zu ≥ 100 % erfüllt wurde. Reine Funktionen —
// Persistenz (Freeze) kommt als injizierbares Storage-Objekt, damit Tests ohne
// localStorage laufen.
//
// Regeln (Owner-Entscheid):
// - Stichtag ist Mitternacht in Europe/Vienna (Kalendertag, siehe calendarDay).
// - Der heutige Tag wird nicht gewertet, solange er nicht erreicht ist — eine
//   laufende Streak bricht nicht mitten am Tag zusammen.
// - Streak-Freeze: 1 Freeze pro Kalenderwoche und Metrik fängt genau einen
//   verpassten Tag auf (Woche = Mo–So des Wiener Kalendertags).
// - Bestwert bleibt sichtbar („Best: 23 · aktuell: 1“) statt harter Reset.
import { weekDates } from "./calendarDay.js";

export const STREAK_FREEZE_KEY = "fuel-streak-freeze";

// Montag der ISO-Woche als Wochen-Schlüssel (Mo–So, Wiener Kalendertag).
export function weekKeyOf(dateISO) {
  const week = weekDates(dateISO);
  return week[0] || dateISO;
}

// entries: [{ date: "YYYY-MM-DD", met: boolean }] (beliebige Reihenfolge).
// freeze: { weekKey, used } | null — Freeze-Stand der Metrik.
// Rückgabe: { current, best, history, freezeUsed, freezeWeek }
//   history = die letzten 14 Einträge (für die Mini-Heatmap).
export function computeStreak(entries, { today, freeze = null } = {}) {
  const sorted = [...(entries || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const history = sorted.slice(-14);

  // Bestwert: längste Folge erfüllter Tage, ohne Freeze.
  let best = 0;
  let run = 0;
  for (const entry of sorted) {
    run = entry.met ? run + 1 : 0;
    if (run > best) best = run;
  }

  // Aktuelle Streak: rückwärts ab heute. Heute selbst zählt nur, wenn erfüllt;
  // ein unerfüllter heutiger Tag bricht nicht (Tag ist noch nicht abgelaufen).
  let current = 0;
  let freezeUsed = false;
  let freezeWeek = null;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const entry = sorted[i];
    if (entry.met) {
      current++;
      continue;
    }
    if (entry.date === today) continue; // heute noch offen → nicht werten
    const weekKey = weekKeyOf(entry.date);
    if (!freezeUsed && freeze && freeze.weekKey === weekKey && !freeze.used) {
      freezeUsed = true;
      freezeWeek = weekKey;
      continue; // Freeze fängt diesen Tag auf
    }
    break;
  }

  return { current, best, history, freezeUsed, freezeWeek };
}

// Freeze-Stand laden/speichern. Map: metric → { weekKey, used }.
export function loadFreezes(storage) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return {};
  try {
    const raw = store.getItem(STREAK_FREEZE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveFreezes(freezes, storage) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return;
  try {
    store.setItem(STREAK_FREEZE_KEY, JSON.stringify(freezes || {}));
  } catch {
    /* Storage voll/privat — Freeze dann eben ohne Persistenz */
  }
}
