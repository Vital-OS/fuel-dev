import { scaleMeal } from "./mealDetails.js";

// "Nochmal kochen": relative Menge eines bestehenden Topfs (1 = wie beim letzten Mal).
export const COOK_AGAIN = { min: 25, max: 200, step: 5, default: 100 }; // Prozent

// Eingabe für einen neuen Topf (createPot), skaliert aus einem bestehenden: Makros, Mikros, Komponenten.
// Die Zutaten sind Freitext und lassen sich nicht sauber umrechnen: bei abweichender Menge wird der Prozentsatz vermerkt.
export function cookAgainInput(pot, percent, today) {
  const factor = Number(percent) / 100;
  if (!Number.isFinite(factor) || factor <= 0) throw new Error("Ungültige Menge.");
  const base = {
    ...pot.macros,
    ...(pot.micros ? { micros: pot.micros } : {}),
    ...(pot.components ? { components: pot.components } : {}),
  };
  const scaled = scaleMeal(base, factor);
  const pct = Math.round(Number(percent));
  return {
    name: pot.name,
    ingredients: pct === 100 || !pot.ingredients ? (pot.ingredients || "") : `${pot.ingredients}\n(Menge: ${pct} % des ursprünglichen Topfs)`,
    cooked_on: today,
    macros: {
      kcal: Math.round(scaled.kcal || 0),
      protein: r1(scaled.protein || 0),
      carbs: r1(scaled.carbs || 0),
      fat: r1(scaled.fat || 0),
    },
    extras: {
      ...(scaled.micros ? { micros: scaled.micros } : {}),
      ...(pot.micros_meta ? { micros_meta: pot.micros_meta } : {}),
      ...(scaled.components ? { components: scaled.components } : {}),
    },
  };
}

// Töpfe: ein gekochtes Gericht (ganzer Topf) + je Tag der gegessene Anteil.
//   pot = { id, name, cooked_on: "YYYY-MM-DD", macros: {kcal,protein,carbs,fat}, micros?, micros_meta?, components?,
//           days: { "YYYY-MM-DD": { fraction: 0..1, meal_id } } }
// Reine Logik ohne Firebase-Import (getestet in tests/pots-logic.test.mjs).

export const PRESETS = [
  { value: 0.25, label: "¼" },
  { value: 1 / 3, label: "⅓" },
  { value: 0.5, label: "½" },
  { value: 2 / 3, label: "⅔" },
  { value: 0.75, label: "¾" },
];

const EPS = 0.005; // unter einem halben Prozent gilt der Topf als leer
const r4 = (v) => Math.round(v * 1e4) / 1e4;
const r1 = (v) => Math.round(v * 10) / 10;

export function eatenFraction(pot) {
  return r4(Object.values(pot.days || {}).reduce((s, d) => s + (Number(d?.fraction) || 0), 0));
}

export function remainingFraction(pot) {
  const rest = r4(1 - eatenFraction(pot));
  return rest < EPS ? 0 : rest;
}

export const isFinished = (pot) => remainingFraction(pot) === 0;

// Was an diesem Tag höchstens eingetragen werden kann: Rest des Topfs + schon eingetragener Anteil des Tages.
export function maxFractionFor(pot, date) {
  return r4(remainingFraction(pot) + (Number(pot.days?.[date]?.fraction) || 0));
}

export function clampFraction(pot, date, fraction) {
  const f = Number(fraction);
  if (!Number.isFinite(f) || f <= 0) return 0;
  const clamped = Math.min(f, maxFractionFor(pot, date));
  return clamped < EPS ? 0 : r4(clamped);
}

export const formatPct = (fraction) => `${Math.round((Number(fraction) || 0) * 100)} %`;

// Tage der Timeline, aufsteigend: Kochtag, alle Tage mit Eintrag, heute (falls ab Kochtag), plus ausdrücklich hinzugefügte.
export function daySlots(pot, today, extra = []) {
  const set = new Set([pot.cooked_on, ...Object.keys(pot.days || {}), ...extra]);
  if (today >= pot.cooked_on) set.add(today);
  return [...set].filter(Boolean).sort();
}

export function scaledMacros(macros, fraction) {
  return {
    kcal: Math.round((macros?.kcal || 0) * fraction),
    protein: r1((macros?.protein || 0) * fraction),
    carbs: r1((macros?.carbs || 0) * fraction),
    fat: r1((macros?.fat || 0) * fraction),
  };
}

// Felder der Tages-Mahlzeit für den gegessenen Anteil (skaliert Makros, Mikros und Zutaten).
export function potMealFields(pot, fraction) {
  const base = {
    ...pot.macros,
    ...(pot.micros ? { micros: pot.micros } : {}),
    ...(pot.micros_meta ? { micros_meta: pot.micros_meta } : {}),
    ...(pot.components ? { components: pot.components } : {}),
  };
  const scaled = scaleMeal(base, fraction);
  return {
    ...scaled,
    ...scaledMacros(pot.macros, fraction),
    type: "meal",
    description: `${pot.name} (${formatPct(fraction)} vom Topf)`,
    notes: "",
    pot_id: pot.id,
    pot_fraction: fraction,
    source: pot.micros_meta?.source || "pot",
  };
}

// Plant eine Tagesänderung: neuer Topf-Stand (optimistisch) + Operation fürs Tages-Log.
// op.kind: "add" (neue Mahlzeit), "patch" (bestehende anpassen), "delete", "none".
export function planDay(pot, date, rawFraction, newMealId) {
  const fraction = clampFraction(pot, date, rawFraction);
  const prev = pot.days?.[date];
  const days = { ...(pot.days || {}) };
  if (fraction === 0) {
    delete days[date];
    return { fraction, date, nextPot: { ...pot, days }, op: prev?.meal_id ? { kind: "delete", mealId: prev.meal_id } : { kind: "none" } };
  }
  const mealId = prev?.meal_id || newMealId;
  days[date] = { fraction, meal_id: mealId };
  return { fraction, date, nextPot: { ...pot, days }, op: { kind: prev?.meal_id ? "patch" : "add", mealId } };
}

// Zeitpunkt der Tages-Mahlzeit: heute = jetzt, sonst Abend des Tages.
export function loggedAtFor(date, today, now = new Date()) {
  return date === today ? now.toISOString() : new Date(`${date}T18:00:00`).toISOString();
}

// Topf bearbeiten: Name/Zutaten/Gesamtwerte übernehmen. Kommt eine neue KI-Schätzung (`extras`), ersetzt sie Mikros/Zutaten;
// ohne sie werden vorhandene Mikros mit dem kcal-Verhältnis mitskaliert (wie der Katalog es bei geänderten Portionen tut).
export function applyPotEdit(pot, { name, ingredients, macros, extras, cooked_on }) {
  const next = { ...pot, name: String(name).trim(), ingredients: String(ingredients || "").trim(), macros };
  if (cooked_on) next.cooked_on = cooked_on;
  if (extras) {
    next.micros = extras.micros;
    next.micros_meta = extras.micros_meta;
    next.components = extras.components;
  } else if (pot.micros && pot.macros?.kcal > 0 && macros.kcal > 0 && macros.kcal !== pot.macros.kcal) {
    const factor = macros.kcal / pot.macros.kcal;
    next.micros = Object.fromEntries(Object.entries(pot.micros).map(([k, v]) => [k, v == null ? null : Math.round(v * factor * 1e4) / 1e4]));
  }
  return next;
}

// ── Topf aus Zutaten (Katalog pro 100 g) ─────────────────────────────────────
// Gegenstück zu coach-dev backend/fuel/pot_zutaten.py: Σ(Gramm × Wert/100 g), Makros UND Mikros im selben Schritt.
// Unbekannte Mikros bleiben unbekannt (kein 0-Auffüllen). Jede Komponente trägt ihr per_100g-Profil mit, damit
// ein Topf auch ohne Katalog neu gerechnet werden kann.
const MACRO_KEYS = ["kcal", "protein", "carbs", "fat"];

// Katalogeintrag → flaches Profil pro 100 g (Makros + Mikros; fiber → fiber_g).
export function ingredientProfile(item) {
  const m = item?.macros || {};
  const micros = { ...(item?.micros || {}) };
  if (m.fiber != null && micros.fiber_g == null) micros.fiber_g = m.fiber;
  const prof = {};
  for (const k of MACRO_KEYS) prof[k] = Number(m[k]) || 0;
  for (const [k, v] of Object.entries(micros)) if (v != null && Number.isFinite(Number(v))) prof[k] = Number(v);
  return prof;
}

export function rowFromIngredient(item, amount = "") {
  return { ingredient_id: item.id, name: item.name, amount, per_100g: ingredientProfile(item), source: item.source || "catalog" };
}

// Zeilen {ingredient_id, name, amount (Gramm), per_100g, source} → { macros, extras:{micros, micros_meta, components} }; null ohne gültige Zeile.
export function potFromRows(rows, now = new Date()) {
  const valid = (rows || []).filter((r) => r.per_100g && Number(r.amount) > 0);
  if (!valid.length) return null;
  const totals = {};
  const components = valid.map((r) => {
    const grams = Number(r.amount);
    const f = grams / 100;
    for (const [k, v] of Object.entries(r.per_100g)) totals[k] = (totals[k] || 0) + v * f;
    return {
      name: r.name, ingredient_id: r.ingredient_id, qty_text: `${grams} g`, amount_g: r1(grams),
      ...Object.fromEntries(MACRO_KEYS.map((k) => [k, r1((r.per_100g[k] || 0) * f)])),
      per_100g: r.per_100g, micros_source: r.source || "catalog",
    };
  });
  const micros = Object.fromEntries(Object.entries(totals).filter(([k]) => !MACRO_KEYS.includes(k)).map(([k, v]) => [k, Math.round(v * 1e4) / 1e4]));
  return {
    macros: { kcal: Math.round(totals.kcal || 0), protein: r1(totals.protein || 0), carbs: r1(totals.carbs || 0), fat: r1(totals.fat || 0) },
    extras: {
      micros,
      micros_meta: {
        source: "ingredient_catalog", method: "ingredients_sum", reference_grams: r1(valid.reduce((s, r) => s + Number(r.amount), 0)),
        scaling_factor: 1, resolved_at: now.toISOString(), ingredient_ids: valid.map((r) => r.ingredient_id),
      },
      components,
    },
  };
}

// Gespeicherte Komponenten (mit per_100g) → Formularzeilen; Komponenten ohne Profil (KI-Schätzung/Altbestand) fallen weg.
export function rowsFromComponents(components) {
  return (components || []).filter((c) => c.ingredient_id && c.per_100g && c.amount_g > 0)
    .map((c) => ({ ingredient_id: c.ingredient_id, name: c.name, amount: String(c.amount_g), per_100g: c.per_100g, source: c.micros_source || "catalog" }));
}

export const ingredientsText = (rows) => (rows || []).filter((r) => Number(r.amount) > 0).map((r) => `${Number(r.amount)} g ${r.name}`).join(", ");
