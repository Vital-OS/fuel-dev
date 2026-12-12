// Zeitbewusste Nudges (Issue #95): Fortschritt in Relation zur Tageszeit —
// die Tendenz-Zeile der Cards bekommt einen echten „Warum jetzt“-Kontext.
// Reine Funktionen, Storage injizierbar (Tests ohne localStorage).
//
// Dosierung (Owner-Entscheid, kritisch):
// - max. 1 aktiver Nudge im ganzen Dashboard (Priorität Wasser > Protein)
// - nach Interaktion 2 h Ruhezeit pro Metrik
// - v1 nur in-App, keine Push-Benachrichtigungen
import { calendarDay } from "./calendarDay.js";

export const WAKE_START_HOUR = 7;
export const WAKE_END_HOUR = 22;
export const NUDGE_COOLDOWN_MS = 2 * 60 * 60 * 1000;
export const NUDGE_COOLDOWN_KEY = "fuel-nudge-cooldown";

// Aktuelle Wiener Zeit als { date, hour, minute } — Kalendertag über calendarDay,
// damit Mitternachts-Rollover in Europe/Vienna stimmt.
export function viennaNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Vienna",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { date: calendarDay(now), hour: get("hour"), minute: get("minute") };
}

// Linearer Soll-Fortschritt über den Wachtag (7–22 Uhr), 0–100 %.
export function expectedPctAt(hour, wakeStart = WAKE_START_HOUR, wakeEnd = WAKE_END_HOUR) {
  if (hour <= wakeStart) return 0;
  if (hour >= wakeEnd) return 100;
  return ((hour - wakeStart) / (wakeEnd - wakeStart)) * 100;
}

// Wasser-Nudge: null, wenn kein Nudge nötig (Ziel erreicht, auf Kurs oder
// Cooldown aktiv). Sonst zeitkontextualisierte Meldung.
export function waterNudge({ waterMl, waterGoal, hour, cooldownUntil = 0, now = Date.now() }) {
  if (!(waterGoal > 0)) return null;
  if (cooldownUntil > now) return null;
  const pct = (waterMl / waterGoal) * 100;
  if (pct >= 100) return null;
  if (pct >= expectedPctAt(hour)) return null; // auf Kurs → kein Nudge
  const rest = Math.max(50, Math.ceil((waterGoal - waterMl) / 50) * 50);
  if (hour < 12) return `hinter dem Plan – es ist schon ${hour} Uhr`;
  return `Noch ${rest} ml – gut machbar bis zum Abend`;
}

// Protein-Nudge: schwerer Tagesverlauf → Soll-Kurve abgesenkt (70 %), damit
// der Nudge nicht vormittags grundlos anschlägt.
export function proteinNudge({ protein, proteinGoal, hour, cooldownUntil = 0, now = Date.now() }) {
  if (!(proteinGoal > 0)) return null;
  if (cooldownUntil > now) return null;
  const pct = (protein / proteinGoal) * 100;
  if (pct >= 100) return null;
  if (pct >= expectedPctAt(hour) * 0.7) return null;
  const rest = Math.max(1, Math.round(proteinGoal - protein));
  if (hour >= 15) return `Noch ${rest} g Protein – das schaffst du bis zum Abend`;
  return `Noch ${rest} g Protein – es ist schon ${hour} Uhr`;
}

// Max. 1 aktiver Nudge im Dashboard: Priorität Wasser > Protein.
export function pickActiveNudge({ water = null, protein = null }) {
  return water ? { metric: "water", text: water } : protein ? { metric: "protein", text: protein } : null;
}

// Cooldowns: Map metric → Timestamp (ms), bis zu dem kein Nudge gezeigt wird.
export function loadCooldowns(storage) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return {};
  try {
    const parsed = JSON.parse(store.getItem(NUDGE_COOLDOWN_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function markInteracted(metric, storage, now = Date.now()) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store || !metric) return now + NUDGE_COOLDOWN_MS;
  const cooldowns = loadCooldowns(store);
  cooldowns[metric] = now + NUDGE_COOLDOWN_MS;
  try {
    store.setItem(NUDGE_COOLDOWN_KEY, JSON.stringify(cooldowns));
  } catch {
    /* ignoriert */
  }
  return cooldowns[metric];
}
