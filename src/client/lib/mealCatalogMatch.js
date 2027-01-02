// Automatic logging must never substitute a partial or ambiguous dish name.
// Identität eines Gerichts ist der gefaltete Name (matchKey: Mengen/Plural/
// Umlaute/Synonyme) — exakte String-Gleichheit hat bei jeder Mengenvariante
// ("2 Käsleberkäsesemmeln" vs. "Käsleberkäsesemmel") einen neuen Katalog-
// Eintrag erzeugt und den KI-Logger jedes Mal in die Schätzung fallen lassen.
import { matchKey, normalizeName } from "./kitchenLogic.js";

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
  return candidates.sort(compareCatalogItems)[0];
}

function compareCatalogItems(a, b) {
  return Number(Boolean(b.verified_at)) - Number(Boolean(a.verified_at))
    || (b.use_count || 0) - (a.use_count || 0);
}

// Use the same winner as submit for historical duplicates.
export function catalogSuggestions(items, text) {
  const prefix = text.match(/^\s*\d+\s*[x×]\s*/i)?.[0] || "";
  const query = normalizeName(text.slice(prefix.length));
  if (query.length < 2) return [];
  const words = query.split(" ");
  const target = matchKey(query);
  const groups = new Map();
  for (const item of items) {
    const name = item?.name || item?.description;
    if (!name || !completeMacros(item)) continue;
    const key = matchKey(name);
    if (!key) continue;
    const previous = groups.get(key);
    if (!previous || compareCatalogItems(item, previous) < 0) groups.set(key, item);
  }
  const hits = [];
  for (const [key, item] of groups) {
    const name = item.name || item.description;
    const normalized = normalizeName(name);
    const rank = key === target ? 0 : normalized.startsWith(query) ? 1 : 2;
    if (rank === 2 && !key.includes(target) && !words.every(word => normalized.includes(word))) continue;
    hits.push({ item, value: prefix + name, rank });
  }
  return hits.sort((a, b) => a.rank - b.rank || (b.item.use_count || 0) - (a.item.use_count || 0)).slice(0, 5);
}
