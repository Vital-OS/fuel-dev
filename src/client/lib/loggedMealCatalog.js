import { normalizeMealMacros } from "./mealMacros.js";
import { mealDetails } from "./mealDetails.js";
import { matchKey } from "./kitchenLogic.js";

// Runs inside the log transaction, including durable offline replay. Its stable
// ID and the log receipt keep retries from duplicating entries or use counts.
// Duplikat-Schutz läuft über den gefalteten Namen (matchKey): "2 Käsleberkäsesemmeln"
// und "Käsleberkäsesemmel" sind dieselbe Speise — exakte Namen haben hier die
// Katalog-Varianten erzeugt.
export function catalogFromLoggedMeal(items, meal) {
  if (!meal.description || meal.catalog_id) return items;
  const next = [...items];
  const idx = next.findIndex(item => matchKey(item.name) === matchKey(meal.description));
  const now = meal.logged_at || meal.time;
  if (idx >= 0) {
    const current = next[idx];
    next[idx] = {
      ...current, use_count: (current.use_count || 0) + 1, last_used_at: now, updated_at: now,
      ...(!current.micros && meal.micros ? { micros: meal.micros, micros_meta: meal.micros_meta || null } : {}),
      ...(!current.components?.length && meal.components?.length ? { components: meal.components } : {}),
    };
  } else {
    next.push({
      ...catalogItemFromHistory(meal), id: `catalog_${meal.id}`, use_count: 1, last_used_at: now, created_at: now, updated_at: now,
    });
  }
  return next;
}

export function catalogItemFromHistory(meal) {
  const { catalog_id, ...details } = mealDetails(meal);
  return {
    ...details, ...normalizeMealMacros(meal),
    kind: "meal", category: meal.type || "meal", meal_type: meal.type || "meal",
    name: meal.description, description: meal.description, notes: meal.notes || "",
    yield_g: meal.grams || meal.components?.reduce((sum, c) => sum + (Number(c.amount_g) || 0), 0) || null,
    source: meal.source || "logged",
    ...(meal.official === true ? { official: true } : {}),
  };
}
