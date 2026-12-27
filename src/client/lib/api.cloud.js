// Cloud channel — Firestore only. No Fastify/local fetch for data.
import * as firestore from "./db.firestore.js";
import { submitCloudLog } from "./cloudOutbox.js";
import { mealFromCatalogItem } from "./catalogMeal.js";
import { matchKey } from "./kitchenLogic.js";
import { viaLocal } from "./localBridge.js";

async function searchOFF(query, limit) {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=${limit}`;
  try {
    const res = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.products || [])
      .filter((p) => p.product_name && p.nutriments?.["energy-kcal_100g"] != null)
      .map((p) => ({
        name: p.product_name,
        brand: p.brands || "",
        kcal: Math.round((p.nutriments["energy-kcal_100g"] ?? 0) * 10) / 10,
        kh: Math.round((p.nutriments.carbohydrates_100g ?? 0) * 10) / 10,
        fett: Math.round((p.nutriments.fat_100g ?? 0) * 10) / 10,
        ew: Math.round((p.nutriments.proteins_100g ?? 0) * 10) / 10,
        _src: "off",
      }));
  } catch (err) {
    console.error("OFF search error:", err);
    return [];
  }
}

// Optimistisch: Schreibaufrufe kehren zurück, sobald der Befehl dauerhaft auf dem Gerät liegt; die Outbox schreibt
// im Hintergrund in die Cloud (Fehler bleiben sichtbar: StorageStatus, "Fehlgeschlagene Änderung verwerfen").
const BG = { background: true };

function normalizePath(path) {
  return path.startsWith("/api/") ? path.slice(4) : path;
}

async function cloudFetchJson(path) {
  const normPath = normalizePath(path);

  if (normPath.startsWith("/nutrition/log")) {
    const url = new URL(path, window.location.origin);
    const date = url.searchParams.get("date");
    return { data: await firestore.getNutritionLog(date) };
  }
  if (normPath === "/nutrition/catalog") {
    return { items: await firestore.getNutritionCatalog() };
  }
  if (normPath.startsWith("/nutrition/history")) {
    const url = new URL(path, window.location.origin);
    const limitCount = parseInt(url.searchParams.get("limit") || "30");
    return { ok: true, history: await firestore.getMealsHistory(limitCount) };
  }
  if (normPath.startsWith("/nutrition/notes")) {
    const url = new URL(path, window.location.origin);
    const date = url.searchParams.get("date");
    return { content: await firestore.getNotes(date) };
  }
  if (normPath.startsWith("/supplements/catalog")) {
    return { items: await firestore.getSupplementsCatalog() };
  }
  if (normPath.startsWith("/supplements/log")) {
    const url = new URL(path, window.location.origin);
    const date = url.searchParams.get("date");
    return { data: await firestore.getSupplementLog(date) };
  }
  if (normPath.startsWith("/nutrition/search")) {
    const url = new URL(path, window.location.origin);
    const q = url.searchParams.get("q");
    const limit = parseInt(url.searchParams.get("limit") || "20");
    const [catalogResults, offResults] = await Promise.all([
      firestore.searchNutritionCatalog(q, limit),
      searchOFF(q, limit),
    ]);
    const normalizedCatalog = catalogResults.map(i => ({
      ...i,
      ew: i.protein,
      kh: i.carbs,
      fett: i.fat
    }));
    const results = [...normalizedCatalog, ...offResults];
    return { ok: true, count: results.length, results };
  }
  if (normPath.startsWith("/nutrition/weekly")) {
    const parts = normPath.split("/");
    const year = parseInt(parts[parts.length - 2]);
    const week = parseInt(parts[parts.length - 1]);
    return await firestore.getWeeklyMicros(year, week);
  }
  if (normPath.startsWith("/nutrition/fasting")) {
    const url = new URL(path, window.location.origin);
    const days = parseInt(url.searchParams.get("days") || "14");
    const windows = await firestore.getFastingWindows(days);
    return { ok: true, windows };
  }
  if (normPath === "/fuel-firestore/status" || normPath === "/health") {
    return { ok: true, mode: "cloud" };
  }

  throw new Error(`fetchJson: unmapped cloud path: ${path}`);
}

function normalizeMealName(n) {
  return String(n || "").trim().toLowerCase().replace(/\s+/g, " ");
}

async function cloudPostJson(path, body) {
  const normPath = normalizePath(path);

  if (normPath === "/fuel-firestore/ping") return { ok: true };

  if (normPath === "/nutrition/log") {
    let meal = body.meal;
    if (!meal && body.catalog_item_id) {
      const item = (await firestore.getNutritionCatalog()).find(i => i.id === body.catalog_item_id);
      if (!item) throw new Error("Katalogeintrag nicht gefunden.");
      const addonIds = Array.isArray(body.catalog_addon_ids) ? body.catalog_addon_ids : (item.default_addon_ids || []);
      meal = mealFromCatalogItem(item, { addonIds, grams: body.grams });
    }
    const prepared = meal ? { ...meal,
      id: meal.id || crypto.randomUUID(),
      logged_at: meal.logged_at || meal.time || new Date().toISOString(),
    } : null;
    const result = await submitCloudLog("nutrition", body.date, { ...body, meal: prepared }, BG);
    return result;
  }

  // Notizen, Kataloge und Mikros laufen wie die Logs über die Offline-Outbox (cloudOutbox.js):
  // ohne Netz auf dem Gerät gespeichert und später in Reihenfolge nachgeschrieben.
  if (normPath === "/nutrition/notes") {
    const result = await submitCloudLog("notes", body.date, { content: body.content }, BG);
    return { ok: true, ...(result.queued && { queued: true }) };
  }

  if (normPath === "/nutrition/catalog") {
    const input = { ...body.item, id: body.item?.id || crypto.randomUUID() };
    // Namens-Treffer behält die ID des bestehenden Eintrags — hier schon auflösen (aus dem lokal sichtbaren,
    // inkl. offener Änderungen projizierten Katalog), damit Rückgabe und späterer Replay dieselbe ID tragen.
    const known = (await firestore.getNutritionCatalog().catch(() => [])).find(i => i.id === input.id || normalizeMealName(i.name) === normalizeMealName(input.name));
    const item = { ...input, id: known ? known.id : input.id };
    const result = await submitCloudLog("catalog:nutrition", null, { op: "upsert", item, matchName: true }, BG);
    return { ok: true, item, ...(result.queued && { queued: true }) };
  }

  if (normPath === "/nutrition/micros") {
    // body.items = neue Mikro-Schätzungen; Merge (gleicher meal_name ersetzt) passiert beim Schreiben in der Outbox.
    const result = await submitCloudLog("micros", null, { items: body.items }, BG);
    return { ok: true, ...(result.queued && { queued: true }) };
  }

  if (normPath === "/supplements/log") {
    let intake = body.intake ? { ...body.intake } : null;
    if (intake && !intake.name && intake.supplement_id) {
      intake.name = (await firestore.getSupplementsCatalog()).find(i => i.id === intake.supplement_id)?.name || intake.supplement_id;
    }
    if (intake) intake.id = intake.id || crypto.randomUUID();
    return submitCloudLog("supplements", body.date, { ...body, intake }, { background: true });
  }

  if (normPath === "/supplements/catalog") {
    const item = { ...body, id: body.id || crypto.randomUUID() };
    const result = await submitCloudLog("catalog:supplements", null, { op: "upsert", item }, BG);
    return { ok: true, item, ...(result.queued && { queued: true }) };
  }

  throw new Error(`postJson: unmapped cloud path: ${path}`);
}

async function cloudPatchJson(path, body) {
  const normPath = normalizePath(path);

  if (normPath === "/nutrition/log") {
    const sourceMeal = body.new_date ? (await firestore.getNutritionLog(body.date)).meals?.find(m => m.id === body.meal_id) : null;
    return submitCloudLog("nutrition", body.date, {
      ...body, source_meal: sourceMeal || null, move_id: body.new_date ? crypto.randomUUID() : null, meal: body.meal?.time ? { ...body.meal, logged_at: body.meal.time } : body.meal,
    }, BG);
  }
  if (normPath === "/supplements/log") {
    return submitCloudLog("supplements", body.date, body, BG);
  }

  throw new Error(`patchJson: unmapped cloud path: ${path}`);
}

async function cloudDeleteJson(path) {
  const normPath = normalizePath(path);

  if (normPath.startsWith("/nutrition/catalog/")) {
    const result = await submitCloudLog("catalog:nutrition", null, { op: "delete", id: normPath.split("/").pop() }, BG);
    return { ok: true, ...(result.queued && { queued: true }) };
  }
  if (normPath.startsWith("/supplements/catalog/")) {
    const result = await submitCloudLog("catalog:supplements", null, { op: "delete", id: normPath.split("/").pop() }, BG);
    return { ok: true, ...(result.queued && { queued: true }) };
  }

  throw new Error(`deleteJson: unmapped cloud path: ${path}`);
}

// ---- Weiche: lokaler Server (coach-api) statt Firebase, mit Spiegelung nach Firestore ----
// Läuft eine Anfrage lokal (Firebase nicht erreichbar, siehe localBridge.js), geht jede Schreibänderung
// zusätzlich über den normalen Cloud-Pfad (Offline-Outbox): Firestore bekommt sie, sobald Netz da ist.
// Damit beide Seiten denselben Eintrag meinen, vergibt der Client die ID vorab.

async function withClientIds(norm, body) {
  if (!body || typeof body !== "object") return body;
  try {
    if (norm === "/nutrition/log" && !body.delete_meal_id && body.water_ml == null) {
      let meal = body.meal;
      if (!meal && body.catalog_item_id) {
        const item = (await firestore.getNutritionCatalog()).find((i) => i.id === body.catalog_item_id);
        if (!item) return body;
        const addonIds = Array.isArray(body.catalog_addon_ids) ? body.catalog_addon_ids : (item.default_addon_ids || []);
        meal = mealFromCatalogItem(item, { addonIds, grams: body.grams });
      }
      if (!meal) return body;
      const { catalog_item_id, catalog_addon_ids, ...rest } = body;
      return { ...rest, meal: { ...meal, id: meal.id || crypto.randomUUID(), logged_at: meal.logged_at || meal.time || new Date().toISOString() } };
    }
    if (norm === "/supplements/log" && body.intake) {
      return { ...body, intake: { ...body.intake, id: body.intake.id || crypto.randomUUID() } };
    }
    if ((norm === "/supplements/catalog" || norm === "/nutrition/catalog") && !body.id && !body.item) {
      return { ...body, id: crypto.randomUUID() };
    }
  } catch (err) {
    console.warn("Client-ID vorab nicht möglich:", err);
  }
  return body;
}

function mirrorToCloud(label, fn) {
  // Im Hintergrund: Fehler blockieren die lokale Antwort nicht, bleiben aber sichtbar (Konsole + Outbox-Status).
  Promise.resolve().then(fn).catch((err) => console.warn(`Firestore-Spiegel (${label}) fehlgeschlagen:`, err));
}

export async function fetchJson(path) {
  const local = await viaLocal("GET", path);
  return local.used ? local.value : cloudFetchJson(path);
}

export async function postJson(path, body) {
  const sendBody = await withClientIds(normalizePath(path), body);
  const local = await viaLocal("POST", path, sendBody);
  if (!local.used) return cloudPostJson(path, body);
  mirrorToCloud(`POST ${path}`, () => cloudPostJson(path, sendBody));
  return local.value;
}

export async function patchJson(path, body) {
  const local = await viaLocal("PATCH", path, body);
  if (!local.used) return cloudPatchJson(path, body);
  mirrorToCloud(`PATCH ${path}`, () => cloudPatchJson(path, body));
  return local.value;
}

export async function deleteJson(path) {
  const local = await viaLocal("DELETE", path);
  if (!local.used) return cloudDeleteJson(path);
  mirrorToCloud(`DELETE ${path}`, () => cloudDeleteJson(path));
  return local.value;
}
