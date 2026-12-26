// Ballaststoff-Tendenz — aus der geloggten Nahrung geschätzt, nie manuell
// geloggt (Owner-Entscheid 2026-12-09): Ballaststoffe sind „so flüchtig wie
// Wasser", deshalb keine Gramm-Anzeige und kein Eingabefeld im UI — intern
// wird mit Gramm gerechnet, angezeigt wird nur die Tendenz (↑ / — / ↓)
// gegen den D-A-CH-Richtwert (fiber_g in shared/config/dach.mjs, 30 g/Tag).
//
// Kern-Testfall „Reis ist nicht gleich Reis": die Sorte im Namen entscheidet —
// Basmati/Jasmin = „quasi Weißbrot" (kaum Fiber), Parboiled mittel, brauner
// Naturreis gut, Wildreis am besten.
//
// Wertigkeit der Schätzpfade:
//   1. micros.fiber_g — KI-Schätzung (Vertex-Prompt) bzw. Katalog-Snapshot
//      (skaliert automatisch in scaleMeal/scaleKnownMicros mit).
//   2. Katalog-Hint — per-100-g-Herstellerangaben der Grundzutat-Bausteine,
//      skaliert auf die geloggten kcal des Eintrags.
//   3. Lebensmittelklassen-Heuristik — Sorte/Klasse im Namen erkennen und
//      über die Kaloriendichte schätzen (funktioniert ohne KI, STORE_BUILD).
//      Die kcal-Dichte (fiber g je kcal) ist gegen roh/gekocht-Verwechslung
//      robust: 100 g roher Reis (~365 kcal, 1,3 g Fiber) und ~270–300 g
//      gekochter Reis (~365 kcal) liefern dieselbe Schätzung.
import { DACH, getStatus } from "../../shared/config/dach.mjs";

const round1 = (value) => Math.round(value * 10) / 10;

// ── Lebensmittelklassen ──────────────────────────────────────────────────────
// fiberPer100/kcalPer100 je 100 g des Lebensmittels; USDA FoodData Central,
// Werte per 100 g roh (Reis) bzw. handelsüblich (Brot/Obst/Gemüse), gerundet.
// Sortiert von spezifisch nach generell — der erste Treffer gewinnt, damit
// „Basmati Reis" die Basmati-Klasse trifft und nicht die generische Reis-
// Klasse. Reis wird nie auf einen Wert gefaltet: jede Sorte hat ihre Klasse.
const FIBER_CLASSES = [
  { keys: ["wildreis", "wild rice"], fiberPer100: 6.2, kcalPer100: 357, note: "USDA FDC 169726 (Wild rice, raw)" },
  { keys: ["naturreis", "brown rice", "vollkornreis", "brauner reis"], fiberPer100: 3.6, kcalPer100: 367, note: "USDA FDC 169703 (Rice, brown, long-grain, raw)" },
  { keys: ["parboiled"], fiberPer100: 1.8, kcalPer100: 374, note: "USDA FDC 169758 (parboiled, dry)" },
  { keys: ["basmati", "jasmin", "jasmine"], fiberPer100: 1.3, kcalPer100: 365, note: "USDA FDC 169756 (weißer Langkorn, roh)" },
  { keys: ["vollkornbrot", "vollkorn"], fiberPer100: 6.8, kcalPer100: 247, note: "USDA Vollkornweizenbrot, gerundet" },
  { keys: ["haferflocken", "haferbrei", "kornbrei"], fiberPer100: 10.3, kcalPer100: 379, note: "USDA Hafer, trocken" },
  { keys: ["linsen", "bohnen", "kichererbsen", "erbsen", "kidney"], fiberPer100: 10.7, kcalPer100: 353, note: "USDA Linsen roh (Hülsenfrüchte-Klasse)" },
  { keys: ["muesli", "granola"], fiberPer100: 8.0, kcalPer100: 380, note: "Mischung Getreide/Nüsse, gerundet" },
  // Unbenannter Reis fällt konservativ auf die weiße Klasse — im DACH-Alltag
  // ist nicht näher benannter Reis praktisch immer weiß. Kein Falten aller
  // Reissorten auf einen Wert: die Sortenklassen oben kommen zuerst.
  { keys: ["reis", "rice"], fiberPer100: 1.3, kcalPer100: 365, note: "USDA FDC 169756 (weißer Reis, Fallback)" },
  { keys: ["brot", "semmel", "toast", "baguette", "ciabatta", "weissbrot", "laib"], fiberPer100: 2.7, kcalPer100: 266, note: "USDA Weißbrot, gerundet" },
  { keys: ["nudeln", "pasta", "spaghetti", "penne", "fusilli", "makaroni"], fiberPer100: 3.2, kcalPer100: 371, note: "USDA Trockennudeln, gerundet" },
  { keys: ["kartoffel", "kartoffeln", "pommes", "erdapfel"], fiberPer100: 2.2, kcalPer100: 77, note: "USDA Kartoffel, roh" },
  { keys: ["gemuse", "brokkoli", "spinat", "salat", "karotten", "karotte", "tomaten", "tomate", "paprika", "zucchini", "gurke", "zwiebel", "champignons"], fiberPer100: 2.6, kcalPer100: 40, note: "USDA Gemüse-Mittel, gerundet" },
  { keys: ["obst", "apfel", "apfeln", "banane", "bananen", "beeren", "erdbeeren", "himbeeren", "heidelbeeren", "orangen", "birne", "birnen", "weinbeeren"], fiberPer100: 2.4, kcalPer100: 60, note: "USDA Obst-Mittel, gerundet" },
];

// Herstellerangaben der Katalog-Grundzutat-Bausteine (per 100 g), wie in den
// Notes der Katalog-Items dokumentiert — haben Vorrang vor der generischen
// Klassen-Schätzung, wenn der Eintrag per Katalog-ID verlinkt ist.
const CATALOG_FIBER_HINTS = {
  ingredient_clever_basmati_reis_roh: { fiberPer100: 1.0, kcalPer100: 348 }, // fatsecret/fddb: CLEVER Basmati, ungekocht
  ingredient_clever_parboiled_reis_roh: { fiberPer100: 1.4, kcalPer100: 351 }, // fatsecret: CLEVER Parboiled, ungekocht
};

// Umlaut-Faltung wie kitchenLogic.foldToken (ä→a, ö→o, ü→u, ß→ss): Keys sind
// umlautfrei gespeichert, Suchtext wird gefaltet.
const fold = (text) => String(text || "").toLowerCase()
  .replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");

// Wortliste des Namens. Kurze Keys („reis", „brot") matchen nur ganzes Wort —
// „Preiselbeeren" fängt sonst „reis" als Scheintreffer ein; lange Keys
// (≥ 6 Zeichen) matchen auch zusammengesetzte Wörter („roggenvollkornbrot").
function tokenize(text) {
  return fold(text).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
}

// Erste passende Klasse für den Namen (Reihenfolge = Spezifität) oder null.
export function fiberClass(text) {
  const tokens = tokenize(text);
  if (!tokens.length) return null;
  for (const cls of FIBER_CLASSES) {
    for (const key of cls.keys) {
      const k = fold(key).trim();
      if (tokens.includes(k) || (k.length >= 6 && tokens.some((t) => t.includes(k)))) return cls;
    }
  }
  return null;
}

// Fiber je Kalorie: robuster als ein Gramm-Bezug, weil roh/gekocht dieselbe
// Dichte liefert. Per-100-g-Bezug nur als Fallback, wenn keine kcal vorliegen.
function fiberFromKcal(cls, kcal, grams) {
  if (cls == null) return 0;
  if (Number.isFinite(kcal) && kcal > 0) return (kcal * cls.fiberPer100) / cls.kcalPer100;
  if (Number.isFinite(grams) && grams > 0) return (grams * cls.fiberPer100) / 100;
  return 0;
}

function componentFiber(component) {
  const kcal = Number(component?.kcal);
  const cls = fiberClass(component?.name || "");
  if (!cls) return 0; // Eier, Milch, Fleisch …: bekannt ~0 g Fiber
  return fiberFromKcal(cls, kcal, Number(component?.amount_g));
}

// Geschätzte Ballaststoffe eines Log-Eintrags in Gramm. Siehe Dateikopf für
// die Wertigkeit der Pfade. micros.fiber_g kann 0 sein (bekannter Nullwert)
// und wird wie jeder andere bekannte Wert übernommen.
export function estimateMealFiber(meal) {
  const known = Number(meal?.micros?.fiber_g);
  if (Number.isFinite(known) && known >= 0) return round1(known);

  const hint = CATALOG_FIBER_HINTS[meal?.catalog_item_id || meal?.catalog_id];
  const kcal = Number(meal?.kcal);
  if (hint) return round1(fiberFromKcal(hint, kcal, null));

  const components = Array.isArray(meal?.components) ? meal.components : [];
  if (components.length > 0) {
    const total = components.reduce((sum, c) => sum + componentFiber(c), 0);
    // Nur als verlässlich nehmen, wenn mindestens eine Komponente eine Klasse
    // traf — sonst (z.B. Fast-Food-Komponenten ohne Klasse) weiter mit der
    // Beschreibung prüfen.
    if (components.some((c) => fiberClass(c?.name || ""))) return round1(total);
  }

  return round1(fiberFromKcal(fiberClass(meal?.description || ""), kcal, Number(meal?.grams)));
}

// Tages-Summe (g) über alle Mahlzeiten — Basis der Tendenz-Anzeige.
export function dayFiber(meals) {
  return round1((meals || []).reduce((sum, meal) => sum + estimateMealFiber(meal), 0));
}

// D-A-CH-Richtwert (30 g/Tag) — Referenz der Tendenz, konsistent zu getStatus
// der übrigen Mikros: ≥ 90 % = „ok" (↑), 50–90 % = „warning" (—), < 50 % =
// „critical" (↓). Bei 30 g: ↑ ab 27 g, — ab 15 g, darunter ↓.
export const FIBER_DACH_G = DACH.fiber_g?.value;

// → "up" | "neutral" | "down" | null (null = keine aussagekräftigen Daten).
export function fiberTendency(totalGrams, reference = FIBER_DACH_G) {
  if (!Number.isFinite(Number(totalGrams)) || !(reference > 0)) return null;
  const status = getStatus(Number(totalGrams), reference);
  if (status === "ok") return "up";
  if (status === "warning") return "neutral";
  return "down";
}

// UI-Metadaten der Tendenz (de-AT, keine Gramm im sichtbaren Text).
export const FIBER_TENDENCIES = {
  up: {
    glyph: "↑", word: "viele", textClass: "text-emerald-400",
    label: "viele Ballaststoffe",
    aria: "Ballaststoffe-Tendenz: viele (geschätzt aus den heutigen Mahlzeiten, an der D-A-CH-Referenz orientiert)",
  },
  neutral: {
    glyph: "—", word: "einige", textClass: "text-amber-400",
    label: "einige Ballaststoffe",
    aria: "Ballaststoffe-Tendenz: einige (geschätzt aus den heutigen Mahlzeiten, an der D-A-CH-Referenz orientiert)",
  },
  down: {
    glyph: "↓", word: "kaum", textClass: "text-red-400",
    label: "kaum Ballaststoffe",
    aria: "Ballaststoffe-Tendenz: kaum (geschätzt aus den heutigen Mahlzeiten, an der D-A-CH-Referenz orientiert)",
  },
};
