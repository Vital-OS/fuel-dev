// Open Food Facts für den Logger: EAN-Lookup, Namenssuche, Umrechnung auf die gegessene Menge.
//
// Das frühere cgi/search.pl verlangt einen Account (HTTP 503/HTML). Volltext läuft über
// search-a-licious (CORS für die Webapp offen), Barcodes über die v2-Produkt-API in barcode.js.
import { lookupBarcode, normalizeBarcode } from "./barcode.js";
import { scaleKnownMicros } from "./knownMicros.js";

const OFF_SEARCH_URL = "https://search.openfoodfacts.org/search";
const OFF_FIELDS = "code,product_name,brands,quantity,countries_tags,nutriments";
const SEARCH_TIMEOUT_MS = 8000;
// Darunter lieber kein Treffer als die Werte eines falschen Produkts.
const MIN_SCORE = 0.7;
const STOPWORDS = new Set(["mit", "und", "von", "der", "die", "das", "dem", "den", "ein", "eine", "in", "im", "an", "auf", "aus", "zum", "zur", "the", "and", "with", "of"]);

export function normalizeText(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function queryTokens(text) {
  return normalizeText(text).split(" ").filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

// Anteil der Suchwörter in Name+Marke eines Treffers (Präfix-Match: "rindfleisch" passt zu "rindfleischfuellung").
export function overlapScore(query, hitText) {
  const q = [...new Set(queryTokens(query))];
  if (!q.length) return 0;
  const words = normalizeText(hitText).split(" ").filter(Boolean);
  const matched = q.filter((t) => words.some((w) => w.startsWith(t) || (w.length >= 4 && t.startsWith(w))));
  return matched.length / q.length;
}

const cleanBrand = (brands) =>
  (Array.isArray(brands) ? brands : String(brands || "").split(","))
    .map((b) => String(b).trim().replace(/^[a-z]{2}:/, ""))
    .filter(Boolean)
    .join(", ");

const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;

function mapHit(p) {
  const n = p?.nutriments || {};
  const name = String(p?.product_name || "").trim();
  if (!name || n["energy-kcal_100g"] == null) return null;
  return {
    name,
    brand: cleanBrand(p.brands),
    kcal: r1(n["energy-kcal_100g"]),
    kh: r1(n.carbohydrates_100g),
    fett: r1(n.fat_100g),
    ew: r1(n.proteins_100g),
    barcode: p.code || "",
    countries: p.countries_tags || [],
    _src: "off",
  };
}

async function fetchHits(q, signal) {
  try {
    const timeout = AbortSignal.timeout(SEARCH_TIMEOUT_MS);
    const res = await fetch(`${OFF_SEARCH_URL}?q=${encodeURIComponent(q)}&page_size=50&fields=${OFF_FIELDS}`, {
      headers: { Accept: "application/json" },
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!res.ok || !(res.headers.get("content-type") || "").includes("json")) return [];
    const data = await res.json();
    return Array.isArray(data?.hits) ? data.hits : [];
  } catch {
    return [];
  }
}

// OFF verlangt alle Wörter als ganze Wörter ("tortelloni rind" findet nichts, "tortelloni rindfleisch" schon).
// Darum: volle Anfrage, dann die längsten Einzelwörter, danach alles nach Wortüberlappung ordnen.
export async function searchOffProducts(query, limit = 20, { signal } = {}) {
  const text = String(query || "").trim();
  if (!text) return [];
  const tokens = [...new Set(queryTokens(text))].sort((a, b) => b.length - a.length);
  const variants = [...new Set([text, ...tokens.slice(0, 3)])];
  const seen = new Map();
  for (const [i, variant] of variants.entries()) {
    for (const hit of await fetchHits(variant, signal)) if (hit.code && !seen.has(hit.code)) seen.set(hit.code, hit);
    if (i === 0 && seen.size >= limit) break;
  }
  const results = [];
  for (const hit of seen.values()) {
    const item = mapHit(hit);
    if (!item) continue;
    const score = overlapScore(text, `${item.name} ${item.brand}`);
    if (score <= 0) continue;
    results.push({ ...item, _score: Math.round((score + (item.countries.includes("en:austria") ? 0.05 : 0)) * 100) / 100 });
  }
  return results.sort((a, b) => b._score - a._score).slice(0, limit);
}

// Produkt für den Logger: EAN zuerst (sicher), dann Name+Marke. Liefert Werte pro 100 g oder null. Wirft nie.
export async function findOffProduct({ query = "", brand = "", barcode = "" } = {}, { signal } = {}) {
  const code = String(barcode || "").replace(/\s/g, "");
  if (code) {
    try {
      normalizeBarcode(code);
      const meal = await lookupBarcode(code, { signal });
      return {
        name: meal.description, brand: "", barcode: code,
        per100: { kcal: meal.kcal, protein: meal.protein, carbs: meal.carbs, fat: meal.fat },
      };
    } catch { /* ungültige/unbekannte EAN: weiter mit dem Namen */ }
  }
  const text = `${query} ${brand}`.trim();
  if (!text) return null;
  const hits = await searchOffProducts(text, 10, { signal });
  const hit = hits.find((h) => overlapScore(text, `${h.name} ${h.brand}`) >= MIN_SCORE);
  if (!hit) return null;
  return {
    name: hit.name, brand: hit.brand, barcode: hit.barcode,
    per100: { kcal: hit.kcal, protein: hit.ew, carbs: hit.kh, fat: hit.fett },
  };
}

// OFF-Werte pro 100 g auf die gegessene Menge. Mikros stammen aus der KI-Schätzung der ursprünglichen
// Menge und skalieren mit dem kcal-Verhältnis mit, damit sie der korrigierten Portion nicht widersprechen.
export function offMealFields(product, grams, { oldKcal = 0, micros = {} } = {}) {
  const g = Number(grams) > 0 ? Number(grams) : 100;
  const f = g / 100;
  const kcal = r1(product.per100.kcal * f);
  const ratio = oldKcal > 0 && kcal > 0 ? kcal / oldKcal : null;
  return {
    description: [product.name, product.brand].filter(Boolean).join(" · "),
    grams: g,
    kcal,
    protein: r1(product.per100.protein * f),
    carbs: r1(product.per100.carbs * f),
    fat: r1(product.per100.fat * f),
    barcode: product.barcode || undefined,
    source: "openfoodfacts",
    source_url: product.barcode ? `https://world.openfoodfacts.org/product/${product.barcode}` : undefined,
    notes: `Werte aus Open Food Facts${product.barcode ? ` (EAN ${product.barcode})` : ""}: ${g} g × ${product.per100.kcal} kcal/100 g`,
    scaledMicros: ratio ? scaleKnownMicros(micros, ratio) : {},
  };
}
