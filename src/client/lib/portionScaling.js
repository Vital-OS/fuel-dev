import { sumYieldG } from "./mealComponents.js";

// Portion Scaling (#79): einzelne Zutat einer Mahlzeit auf eine neue Menge
// ändern. Bekannte Nährwerte der Zutat skalieren proportional mit, fehlende
// Werte bleiben unbekannt (null) — nie Null. Andere Zutaten bleiben unverändert.

const MACRO_KEYS = ["kcal", "protein", "carbs", "fat"];
const round6 = (v) => Math.round(v * 1e6) / 1e6;

function scaleValue(value, factor) {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return null;
  const n = Number(value);
  if (n < 0) return null;
  return round6(n * factor);
}

export function scaleComponentAmount(component, newAmountG) {
  const amount = Number(newAmountG);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Ungültige Menge: positive, endliche Grammzahl erwartet.");
  }
  const base = Number(component?.amount_g);
  const factor = Number.isFinite(base) && base > 0 ? amount / base : null;
  return {
    ...component,
    amount_g: Math.round(amount * 10) / 10,
    // Ohne Referenzmenge (amount_g) können Nährwerte nicht proportional
    // skaliert werden — sie bleiben, wie sie sind (ggf. unbekannt).
    ...(factor == null
      ? {}
      : Object.fromEntries(MACRO_KEYS.map((k) => [k, scaleValue(component[k], factor)]))),
  };
}

// Makros einer Mahlzeit aus ihren Zutaten aggregieren. Ein Makro ist genau dann
// null, wenn keine Zutat einen bekannten Wert dafür hat — fehlende Werte werden
// nicht zu Null gerechnet.
export function aggregateComponentMacros(components) {
  const list = Array.isArray(components) ? components : [];
  return Object.fromEntries(MACRO_KEYS.map((key) => {
    const known = list
      .map((c) => c?.[key])
      .filter((v) => v != null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0)
      .map(Number);
    return [key, known.length === 0 ? null : round6(known.reduce((a, b) => a + b, 0))];
  }));
}

// Mahlzeit mit geänderter Zutat-Menge: skaliert nur diese Zutat, aggregiert
// die Makros neu und setzt das Gesamtgewicht auf die Summe der Zutaten.
export function withComponentAmount(meal, index, newAmountG) {
  const components = Array.isArray(meal?.components) ? meal.components : [];
  if (!Number.isInteger(index) || index < 0 || index >= components.length) {
    throw new Error("Unbekannte Zutat.");
  }
  const nextComponents = components.map((c, i) => (i === index ? scaleComponentAmount(c, newAmountG) : c));
  const macros = aggregateComponentMacros(nextComponents);
  const totalGrams = sumYieldG(nextComponents);
  return { ...meal, components: nextComponents, ...macros, grams: totalGrams ?? meal.grams ?? null };
}
