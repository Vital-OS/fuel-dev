// Automatic logging must never substitute a partial or ambiguous dish name.
// Identität eines Gerichts ist der gefaltete Name (matchKey: Mengen/Plural/
// Umlaute/Synonyme) — exakte String-Gleichheit hat bei jeder Mengenvariante
// ("2 Käsleberkäsesemmeln" vs. "Käsleberkäsesemmel") einen neuen Katalog-
// Eintrag erzeugt und den KI-Logger jedes Mal in die Schätzung fallen lassen.
import { matchKey } from "./kitchenLogic.js";

const completeMacros = (item) => ["kcal", "protein", "carbs", "fat"].every((key) => {
  const value = item[key];
  return value != null && !(typeof value === "string" && !value.trim()) && Number.isFinite(Number(value)) && Number(value) >= 0;
});

export function findCatalogMatch(catalog, name) {
  const target = matchKey(name);
  if (!target) return null;
  const candidates = (catalog || []).filter((item) => matchKey(item?.name || item?.description) === target && completeMacros(item));
  if (!candidates.length) return null;
  // Existieren (historische) Duplikate derselben Speise, nehmen wir den besten
  // Eintrag statt abzuwinken — die Schätzung wäre sonst die nächste Variante.
  return candidates.sort(
    (a, b) => (b.verified_at ? 1 : 0) - (a.verified_at ? 1 : 0) || (b.use_count || 0) - (a.use_count || 0)
  )[0];
}
