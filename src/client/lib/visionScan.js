import { assertLegacyAiAvailable } from "./aiAvailability.js";
import { OMEGA3_RULES } from "../../shared/config/omega3.mjs";
import { scanToMeal } from "./mealDetails.js";
import { postJson } from "@api";
import { vertexAI } from "./firebase.js";
import { getGenerativeModel, SchemaType } from "firebase/ai";
import { withAiRetry } from "./aiRetry.js";
import { MICRO_KEYS } from "../../shared/config/dach.mjs";
import { decodeBarcode } from "./barcode.js";
import { findOffProduct, offMealFields } from "./offProducts.js";

// Bild → Makros/Mikros. Herausgelöst aus Log/components/ScannerModal.jsx
// (2026-09-23), damit der Shutter-Frontdoor dieselbe Pipeline nutzt, ohne den
// Modal-Dialog zu rendern. ScannerModal ruft dieselbe Funktion auf — es gibt
// weiterhin genau eine Vision-Implementierung.

const PROMPT =
  "Dies ist ein Foto von Essen, einem Etikett oder einer Einkaufsquittung. Identifiziere die Mahlzeit oder Zutaten und schätze die Nährwerte (Makros) sowie die genauen Mikronährstoffe (Vitamine, Mineralstoffe) so genau wie möglich ab. Gib außerdem in 'grams' an, auf welches Gewicht (in Gramm) sich diese Makros beziehen — von einer erkannten Verpackungsangabe oder sonst deiner besten Schätzung der abgebildeten Portionsgröße. Zerlege die Mahlzeit in Hauptzutaten (components) mit name, qty (z.B. 200g gekocht), kcal, protein, carbs und fat für die jeweilige Zutatenmenge. Übernimm Verpackungswerte mit ihrem Bezugsgewicht. Schätze auch die Ballaststoffe (fiber_g in Gramm für die gesamte Portion) — Reissorte beachten: weißer Reis (Basmati/Jasmin) kaum Ballaststoffe, Parboiled etwas mehr, Naturreis deutlich mehr, Wildreis am meisten. Erfinde bei unbekannten Mikronährstoffen keine Nullwerte. Zuverlässige Angaben gehen vor Schätzung: Lies die EAN-Ziffern unter dem Strichcode ab (barcode, sonst leer), nenne die Marke (brand) und schreibe eine abgebildete Nährwerttabelle EXAKT pro 100 g ab (label_per_100g mit kcal, protein, carbs, fat) — diese Werte nicht schätzen und nicht umrechnen; fehlt die Tabelle im Bild, label_per_100g weglassen.";

// Fotos und kleine Etikettenschrift brauchen unterschiedliche Auflösungen.
export const SCAN_IMAGE_OPTIONS = { food: { maxSize: 1280, quality: 0.82 }, label: { maxSize: 2048, quality: 0.92 } };

// Liefert rohes base64-JPEG.
export async function compressToBase64(file, maxSize = 1280, quality = 0.82) {
  const img = new Image();
  const objectUrl = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  let width = img.width;
  let height = img.height;
  if (width > height && width > maxSize) {
    height *= maxSize / width;
    width = maxSize;
  } else if (height > maxSize) {
    width *= maxSize / height;
    height = maxSize;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality).split(",")[1];
}

// Wirft bei Offline/Analysefehler — Aufrufer zeigen die Meldung und bieten
// einen Retry auf derselben Datei an.
export async function analyzeMealImage(file, { scanType = "food" } = {}) {
  assertLegacyAiAvailable();
  if (!file) throw new Error("Kein Bild übergeben.");
  if (!navigator.onLine) {
    throw new Error("Offline: Der Scan braucht eine Verbindung. Das Foto bleibt ausgewählt und kann später erneut versucht werden.");
  }

  // Strichcode im Foto lesbar (BarcodeDetector): Produktwerte direkt aus Open Food Facts, ohne KI.
  const fromBarcode = await offMealFromPhotoBarcode(file);
  if (fromBarcode) return fromBarcode;

  const options = SCAN_IMAGE_OPTIONS[scanType] || SCAN_IMAGE_OPTIONS.food;
  const b64Raw = await compressToBase64(file, options.maxSize, options.quality);
  const cloud = import.meta.env.VITE_APP_MODE === "client";
  let macrosResult;

  if (cloud) {
    const model = getGenerativeModel(vertexAI, {
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            name: { type: SchemaType.STRING, description: "Identifiziertes Essen" },
            brand: { type: SchemaType.STRING, description: "Marke/Handelsmarke des Produkts, sonst leer" },
            barcode: { type: SchemaType.STRING, description: "EAN-Ziffern unter dem Strichcode, nur wenn vollständig lesbar, sonst leer" },
            label_per_100g: {
              type: SchemaType.OBJECT,
              description: "Nur wenn eine Nährwerttabelle abgebildet ist: die dort gedruckten Werte pro 100 g, exakt abgeschrieben.",
              properties: {
                kcal: { type: SchemaType.NUMBER }, protein: { type: SchemaType.NUMBER },
                carbs: { type: SchemaType.NUMBER }, fat: { type: SchemaType.NUMBER },
              },
            },
            grams: { type: SchemaType.NUMBER, description: "Geschätztes/erkanntes Gewicht der Portion in Gramm, auf das sich die Makros beziehen (z.B. von einer Verpackungsangabe oder geschätzter Portionsgröße)." },
            macros: {
              type: SchemaType.OBJECT,
              properties: {
                kcal: { type: SchemaType.NUMBER },
                protein: { type: SchemaType.NUMBER },
                carbs: { type: SchemaType.NUMBER },
                fat: { type: SchemaType.NUMBER },
              },
              required: ["kcal", "protein", "carbs", "fat"],
            },
            components: {
              type: SchemaType.ARRAY,
              items: { type: SchemaType.OBJECT, properties: {
                name: { type: SchemaType.STRING }, qty: { type: SchemaType.STRING, description: "Menge mit Gramm und Zubereitungszustand, z.B. 200g gekocht" },
                kcal: { type: SchemaType.NUMBER }, protein: { type: SchemaType.NUMBER }, carbs: { type: SchemaType.NUMBER }, fat: { type: SchemaType.NUMBER },
              }, required: ["name", "qty"] },
            },
            micros: {
              type: SchemaType.OBJECT,
              properties: Object.fromEntries(MICRO_KEYS.map((k) => [k, { type: SchemaType.NUMBER, description: k === "fiber_g" ? "Ballaststoffe in Gramm für die gesamte Portion" : "Wert in mg oder ug" }])),
            },
          },
          required: ["name", "grams", "macros", "components"],
        },
      },
    });

    const result = await withAiRetry(() => model.generateContent([
      PROMPT + "\n" + OMEGA3_RULES,
      { inlineData: { data: b64Raw, mimeType: "image/jpeg" } },
    ]));
    macrosResult = JSON.parse(result.response.text());


  } else {
    macrosResult = await postJson("/nutrition/vision", {
      image_b64: b64Raw,
      mime_type: "image/jpeg",
    });
  }

  return applyReliableSources(macrosResult, scanToMeal(macrosResult));
}

const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
const validPer100 = (t) => t && ["kcal", "protein", "carbs", "fat"].every((k) => Number.isFinite(Number(t[k])) && Number(t[k]) >= 0) && Number(t.kcal) > 0;

async function offMealFromPhotoBarcode(file) {
  try {
    const code = await decodeBarcode(file);
    const product = await findOffProduct({ barcode: code });
    if (!product) return null;
    const { scaledMicros, ...fields } = offMealFields(product, 100);
    return { ...clean(fields), micros_meta: { source: "openfoodfacts", method: "product_label", reference_grams: 100, barcode: code } };
  } catch {
    return null; // Kein Strichcode erkennbar / Browser ohne BarcodeDetector: weiter mit Gemini.
  }
}

// Vorrang: EAN bei Open Food Facts > abgeschriebene Nährwerttabelle > Name/Marke bei OFF > KI-Schätzung (markiert).
async function applyReliableSources(result, meal) {
  const withSource = (fields, extra = {}) => {
    const { scaledMicros, ...rest } = fields;
    const { micros: _drop, ...base } = meal;
    return { ...base, ...clean(rest), ...(Object.keys(scaledMicros || {}).length ? { micros: scaledMicros } : {}), ...extra };
  };
  const scaleCtx = { oldKcal: meal.kcal, micros: meal.micros || {} };

  if (result.barcode) {
    const product = await findOffProduct({ barcode: result.barcode });
    if (product) return withSource(offMealFields(product, result.grams, scaleCtx), { micros_meta: { source: "openfoodfacts", method: "product_label", barcode: product.barcode } });
  }

  if (validPer100(result.label_per_100g)) {
    const t = result.label_per_100g;
    const product = { name: result.name || meal.description, brand: result.brand || "", barcode: "", per100: { kcal: Number(t.kcal), protein: Number(t.protein), carbs: Number(t.carbs), fat: Number(t.fat) } };
    const f = offMealFields(product, result.grams, scaleCtx);
    return withSource(f, {
      source: "label", source_url: undefined,
      notes: `Werte von der Packung (Nährwerttabelle, pro 100 g): ${f.grams} g × ${t.kcal} kcal/100 g`,
      micros_meta: { source: "label", method: "product_label", reference_grams: f.grams },
    });
  }

  // Nur mit erkannter Marke (= Handelsprodukt): ein Teller "Spaghetti Bolognese" darf nie auf ein Fertiggericht matchen.
  const product = result.brand ? await findOffProduct({ query: result.name, brand: result.brand }) : null;
  if (product) return withSource(offMealFields(product, result.grams, scaleCtx), { micros_meta: { source: "openfoodfacts", method: "product_name_match", barcode: product.barcode } });

  return { ...meal, notes: "Geschätzt (KI): weder EAN noch Nährwerttabelle erkannt, kein Treffer in Open Food Facts" };
}
