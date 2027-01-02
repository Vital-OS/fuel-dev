import { isCloudRuntime } from "./cloudEnv.js";
import { assertLegacyAiAvailable } from "./aiAvailability.js";
import { OMEGA3_RULES } from "../../shared/config/omega3.mjs";
import { postJson } from "@api";
import { vertexAI } from "./firebase.js";
import { getGenerativeModel, SchemaType } from "firebase/ai";
import { withAiRetry } from "./aiRetry.js";
import { MICRO_KEYS } from "../../shared/config/dach.mjs";
import { knownMicros } from "./knownMicros.js";
import { findCatalogMatch } from "./mealCatalogMatch.js";
import { catalogToMeal } from "./mealDetails.js";
import { findOffProduct, offMealFields } from "./offProducts.js";
export { findCatalogMatch } from "./mealCatalogMatch.js";

export const isCloud = () => typeof window !== "undefined" && isCloudRuntime();

// "3x Stiegl Hell" → { qty: 3, rest: "Stiegl Hell" }. Ohne Präfix qty=1.
export function parseQuantityPrefix(text) {
  const m = text.trim().match(/^(\d+)\s*[x×]\s*(.+)$/i);
  if (m) return { qty: Math.max(1, parseInt(m[1], 10)), rest: m[2].trim() };
  return { qty: 1, rest: text.trim() };
}

import { normalizeComponents, amountToGrams } from "./mealComponents.js";
export { amountToGrams, normalizeComponents, sumYieldG } from "./mealComponents.js";

// Gemeinsames Response-Schema für Makro/Mikro-Analyse (AI-Logger + Re-Analyse).
export async function analyzeMealText(promptText) {
  assertLegacyAiAvailable();
  const model = getGenerativeModel(vertexAI, {
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          name: { type: SchemaType.STRING, description: "Gefundenes Essen" },
          type: { type: SchemaType.STRING, description: "breakfast|lunch|dinner|snack" },
          macros: {
            type: SchemaType.OBJECT,
            properties: {
              kcal: { type: SchemaType.NUMBER },
              protein: { type: SchemaType.NUMBER },
              carbs: { type: SchemaType.NUMBER },
              fat: { type: SchemaType.NUMBER }
            },
            required: ["kcal", "protein", "carbs", "fat"]
          },
          micros: {
            type: SchemaType.OBJECT,
            properties: Object.fromEntries(MICRO_KEYS.map(k => [k, { type: SchemaType.NUMBER, description: k === "fiber_g" ? "Ballaststoffe in Gramm für die gesamte Portion" : "Wert in mg oder ug" }]))
          },
          product: {
            type: SchemaType.OBJECT,
            description: "NUR wenn genau ein verpacktes Handelsprodukt gemeint ist (z.B. 'Spar Feine Küche Tortelloni mit Rindfleisch'); bei Selbstgekochtem oder mehreren Produkten weglassen.",
            properties: {
              query: { type: SchemaType.STRING, description: "Produktname ohne Marke und ohne Mengenangabe" },
              brand: { type: SchemaType.STRING, description: "Marke oder Handelsmarke, sonst leer" },
              barcode: { type: SchemaType.STRING, description: "EAN, falls im Text genannt, sonst leer" },
              grams: { type: SchemaType.NUMBER, description: "Gegessene Menge in Gramm (aus dem Text, sonst beste Portionsschätzung)" }
            },
            required: ["query"]
          },
          components: {
            type: SchemaType.ARRAY,
            description: "Hauptzutaten der Mahlzeit mit geschätzter Menge in Gramm",
            items: {
              type: SchemaType.OBJECT,
              properties: {
                name: { type: SchemaType.STRING },
                qty: { type: SchemaType.STRING, description: "Menge wie interpretiert, z.B. '200g roh' oder '1 Scheibe'" },
                kcal: { type: SchemaType.NUMBER },
                protein: { type: SchemaType.NUMBER },
                carbs: { type: SchemaType.NUMBER },
                fat: { type: SchemaType.NUMBER }
              },
              required: ["name"]
            }
          }
        },
        // Ohne required bleibt macros optional — das Modell konnte es bei
        // Unsicherheit einfach weglassen, statt zu schätzen. Landete dann in
        // der Pending-Queue ("keine Makros erkannt"), obwohl eine Schätzung
        // fast immer möglich gewesen wäre.
        required: ["name", "macros"]
      }
    }
  });

  const prompt = `Analysiere folgende Mahlzeit/Lebensmittel und schätze die Makronährstoffe sowie die absoluten Mikronährstoffe (Vitamine, Mineralstoffe) so exakt wie möglich.
Erhalte Stückzahlen und Mengen im Namen. Berechne alle Werte für die gesamte beschriebene Mahlzeit.
Für Leberkäsesemmeln und Käsleberkäsesemmeln ohne genauere Mengen gilt als Standard je Stück 125 g Belag und 65 g Semmel. Schlüssle Belag und Semmeln getrennt auf und gib die Stückzahl der Semmeln an. Explizite Angaben haben Vorrang.
Gib IMMER eine Makro-Schätzung ab, auch bei ungenauer/unvollständiger Beschreibung — nutze plausible Standardportionen statt die Werte wegzulassen.
Ordne außerdem "type" zu (breakfast/lunch/dinner/snack), falls aus dem Text oder der Tageszeit ableitbar, sonst "snack".
Zerlege die Mahlzeit zusätzlich in ihre Hauptzutaten mit geschätzter Menge in Gramm ("components"); "qty" jeweils so, wie du die Menge interpretiert hast (z.B. "200g roh").
Schätze außerdem die Ballaststoffe ("fiber_g", in Gramm für die gesamte Portion). Achte dabei auf die Sorte im Namen: weißer Reis (Basmati, Jasmin) hat kaum Ballaststoffe (~1 g/100 g roh), Parboiled etwas mehr (~1,8 g), Naturreis deutlich mehr (~3,6 g), Wildreis am meisten (~6 g). Weißbrot ~2,7 g/100 g, Vollkornbrot ~7 g, Hülsenfrüchte und Haferflocken hoch, Eier/Milch/Fleisch ~0.
Trockenwaren (Reis, Nudeln, Pasta, Couscous, Bulgur, Quinoa, Getreide, Mehl, Haferflocken, Hülsenfrüchte) IMMER als Rohgewicht interpretieren, AUSSER es steht explizit "gekocht"/"cooked"/"zubereitet" dabei (roher Reis ~350 kcal/100g, gekochter ~130 — Faktor ~2,7).

Ist genau ein verpacktes Handelsprodukt gemeint, fülle zusätzlich "product" (Name ohne Marke/Menge, Marke, EAN falls genannt, gegessene Gramm). Die Nährwerte werden danach gegen Open Food Facts geprüft; deine Schätzung gilt nur, wenn dort nichts gefunden wird.

Bei bekannten Markenprodukten (z.B. "2 Oreo Cookies", "Milka Schokolade", Fast-Food-Menüs):
nutze dein Wissen über die tatsächliche Nährwerttabelle/Verpackungsangabe des Produkts, nicht
eine grobe generische Schätzung für "Kekse"/"Schokolade" o.ä. Rechne die angegebene Stückzahl
korrekt auf Basis der bekannten Portionsgröße hoch (z.B. "2 Cookies" = 2x Einzelportion laut
Verpackung, nicht 2x eine geschätzte Durchschnittsportion). Bist du dir bei der exakten
Herstellerangabe unsicher, sag das nicht extra — schätze trotzdem, aber möglichst nah an
real bekannten Werten für dieses konkrete Produkt statt an einer Gattungs-Faustregel.

Eingabe: "${promptText}"`;

  return withAiRetry(async () => {
    const result = await model.generateContent(prompt + "\n" + OMEGA3_RULES);
    // Parse inside the retry boundary so invalid model output gets the friendly AI error.
    return JSON.parse(result.response.text());
  });
}

// Loggt einen Katalog-Treffer qty-fach + automatisch verknüpfte Supplemente.
async function logCatalogMatch({ date, qty, match, suppCatalog, entryId, assertOwner }) {
  for (let i = 0; i < qty; i++) {
    assertOwner();
    await postJson("/nutrition/log", {
      date,
      meal: {
        ...catalogToMeal(match),
        ...(entryId ? { id: `${entryId}_meal_${i}` } : {}),
        type: match.meal_type || match.type || "meal",
        notes: "",
        ...(match.id ? { catalog_item_id: match.id } : {}),
      },
    });
  }
  for (const [index, suppId] of (match.linked_supplement_ids || []).entries()) {
    const suppEntry = suppCatalog.find((s) => s.id === suppId);
    if (!suppEntry) continue;
    assertOwner();
    await postJson("/supplements/log", {
      date,
      intake: {
        ...(entryId ? { id: `${entryId}_supp_${index}` } : {}),
        supplement_id: suppEntry.id,
        name: suppEntry.name || suppEntry.id,
        dose: suppEntry.default_dose ?? 0,
        unit: suppEntry.unit || "g",
        time_of_day: suppEntry.default_time_of_day || "morning",
        notes: `Auto via Meal-Katalog: ${match.name}`,
      },
    });
  }
}

// Loggt ein Produkt mit Open-Food-Facts-Werten (EAN, Quelle, Gramm bleiben im Eintrag).
async function logOffMeal({ date, qty, fields, entryId, assertOwner, type = "snack", components }) {
  const { scaledMicros, ...meal } = fields;
  const comps = normalizeComponents(components);
  const hasMicros = Object.keys(scaledMicros).length > 0;
  for (let i = 0; i < qty; i++) {
    assertOwner();
    await postJson("/nutrition/log", {
      date,
      meal: {
        ...(entryId ? { id: `${entryId}_meal_${i}` } : {}),
        type: type || "snack",
        ...Object.fromEntries(Object.entries(meal).filter(([, v]) => v !== undefined)),
        ...(hasMicros ? { micros: scaledMicros, micros_meta: { source: "gemini", method: "meal_estimate_scaled_to_off", resolved_at: new Date().toISOString() } } : {}),
        ...(comps.length ? { components: comps } : {}),
      },
    });
  }
}

// Zentraler Resolve-Pfad fürs Cloud-Logging: Katalog-Match zuerst, sonst
// Vertex-Schätzung inkl. Mikros. Wird sowohl beim initialen Log-Versuch als
// auch bei der Re-Analyse eines wartenden Pending-Eintrags verwendet — genau
// eine Implementierung statt der früheren Kopie in QuickAiLog.jsx.
export async function resolveMealText({ date, rawText, entryId, catalogItems, suppCatalog, assertOwner = () => {} }) {
  assertOwner();
  const { qty, rest } = parseQuantityPrefix(rawText);
  const match = findCatalogMatch(catalogItems, rest);
  if (match) {
    await logCatalogMatch({ date, qty, match, suppCatalog, entryId, assertOwner });
    return { matched: true };
  }

  // Steht eine EAN im Text, braucht es keine KI: Produktwerte kommen direkt aus Open Food Facts.
  const ean = rest.match(/\b\d{8,14}\b/)?.[0];
  if (ean) {
    const product = await findOffProduct({ barcode: ean });
    if (product) {
      const fields = offMealFields(product, amountToGrams(rest.replace(ean, "")) ?? 100);
      await logOffMeal({ date, qty, fields, entryId, assertOwner });
      return { matched: true };
    }
  }

  const parsed = await analyzeMealText(rawText);
  if (!parsed?.macros) throw new Error("Gemini hat keine Makros erkannt.");

  // Verpacktes Produkt: zuverlässige Quelle (Open Food Facts) vor der KI-Schätzung.
  const claimed = parsed.product?.query || parsed.product?.barcode;
  const offProduct = claimed ? await findOffProduct(parsed.product) : null;
  if (offProduct) {
    const fields = offMealFields(offProduct, parsed.product.grams, {
      oldKcal: Number(parsed.macros.kcal) || 0,
      micros: knownMicros(parsed.micros),
    });
    await logOffMeal({ date, qty: 1, fields, entryId, assertOwner, type: parsed.type, components: parsed.components });
    return { matched: false, parsed, source: "openfoodfacts" };
  }

  const mealName = parsed.name || rawText;
  const components = normalizeComponents(parsed.components);
  const micros = knownMicros(parsed.micros);
  const hasMicros = Object.keys(micros).length > 0;

  assertOwner();
  await postJson("/nutrition/log", {
    date,
    meal: {
      ...(entryId ? { id: `${entryId}_meal_0` } : {}),
      type: parsed.type || "snack",
      description: mealName,
      source: "gemini",
      notes: claimed ? "Geschätzt (KI), kein Produkttreffer in Open Food Facts" : "",
      kcal: parsed.macros.kcal || 0,
      protein: parsed.macros.protein || 0,
      carbs: parsed.macros.carbs || 0,
      fat: parsed.macros.fat || 0,
      // Mikros + Zutaten direkt auf den Log-Eintrag (Channel-Parität mit der
      // lokalen CLI, fuel/meal.py::do_meal_log). Das Side-Doc meta/micros
      // bleibt zusätzlich bestehen — die Wochen-Heatmap aggregiert daraus.
      ...(hasMicros
        ? {
            micros,
            micros_meta: {
              source: "gemini",
              method: "meal_estimate",
              resolved_at: new Date().toISOString(),
            },
          }
        : {}),
      ...(components.length ? { components } : {}),
    },
  });

  if (hasMicros) {
    assertOwner();
    await postJson("/nutrition/micros", {
      items: [{
        meal_name: mealName,
        kcal: parsed.macros.kcal || 0,
        ...micros,
      }]
    });
  }

  return { matched: false, parsed };
}
