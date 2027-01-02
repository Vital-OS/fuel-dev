import { historyKey, historyPortion } from "../../lib/foodHistory.js";
import { useFoodDismissals } from "./useFoodDismissals.js";
import { matchKey } from "../../lib/kitchenLogic.js";
import { mealDetails } from "../../lib/mealDetails.js";
import { catalogItemFromHistory } from "../../lib/loggedMealCatalog.js";
import { knownMicros } from "../../lib/knownMicros.js";
import { NUTRIENTS } from "../Micros/utils.js";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { twMerge } from "tailwind-merge";
import { Play, Trash2, Pencil, UtensilsCrossed, Pill, BookmarkPlus, BookmarkCheck, X } from "lucide-react";
import { fetchJson, postJson, deleteJson } from "@api";
import { mealFromCatalogItem } from "../../lib/catalogMeal.js";
import { todayISO } from "../../../shared/utils/validation.mjs";
import CatalogItemEditor from "./CatalogItemEditor.jsx";

const MEAL_TYPES = [
  { value: "breakfast", label: "Frühstück" },
  { value: "lunch",     label: "Mittagessen" },
  { value: "dinner",    label: "Abendessen" },
  { value: "snack",     label: "Snack" },
];

const MEAL_LABEL = Object.fromEntries(MEAL_TYPES.map(({ value, label }) => [value, label]));
const CATEGORY_LABELS = {
  jause: "Jause", restaurant: "Restaurant", billa: "BILLA",
  meal: "Gericht", breakfast: "Frühstück", lunch: "Mittagessen",
  dinner: "Abendessen", snack: "Snack", recipe: "Rezept",
};

function isoDay(ts) {
  return String(ts || "").slice(0, 10);
}

function formatLastUsed(ts) {
  const day = isoDay(ts);
  if (!day) return null;
  const today = todayISO();
  if (day === today) return "heute genutzt";
  const then = new Date(`${day}T12:00:00`);
  const now = new Date(`${today}T12:00:00`);
  const diff = Math.round((now - then) / 86400000);
  if (diff === 1) return "gestern genutzt";
  if (diff > 1 && diff < 7) return `vor ${diff} Tagen genutzt`;
  return `${day} genutzt`;
}

function renderSourceLabel(item) {
  if (item.source === "logged") return "aus Verlauf";
  if (item.source === "gemini") return "aus Log erkannt";
  if (item.source === "manual") return "manuell gepflegt";
  return item.source || "Katalog";
}

// showHistory: der "Food-Verlauf" (unkuratierte Inbox) gehört in den Food-Tab,
// nicht in den eigenständigen Katalog-Tab (User-Vorgabe 2026-09-06). CatalogView
// rendert dieselbe Komponente mit showHistory={false}.
export default function FoodCatalog({ activeDate, showHistory = true, setActiveTab }) {
  const qc = useQueryClient();
  const [detailKey, setDetailKey] = useState(null);

  function details(key, item, portion = item) {
    const open = detailKey === key;
    const values = knownMicros(portion.micros);
    const nutrients = NUTRIENTS.filter(n => n.key in values);
    const missing = NUTRIENTS.filter(n => !(n.key in values));
    return (
      <div className="mt-3 border-t border-white/10 pt-2 text-xs">
        <button type="button" aria-expanded={open} onClick={() => setDetailKey(open ? null : key)}
          className="flex w-full items-center justify-between gap-2 py-2 text-left font-semibold text-sky-300">
          <span>{open ? "Details schließen" : "Nährwerte & Quelle"}</span>
          <span>{nutrients.length ? `${nutrients.length} Werte` : "Keine Mikros"} {open ? "−" : "+"}</span>
        </button>
        {open && <div className="space-y-3 pb-2 text-slate-300">
          <p className="break-words font-semibold text-slate-100">{portion.description || item.name}</p>
          <p>{portion.grams > 0 ? `Für ${portion.grams} ${item.unit || "g"}` : "Pro Portion · Menge unbekannt"}
            {" · Quelle: "}{item.micros_meta?.source || item.source || "unbekannt"}
            {item.barcode && ` · EAN ${item.barcode}`}
          </p>
          {/^https?:\/\//i.test(item.source_url) && <a className="block break-all text-sky-300 underline" href={item.source_url} target="_blank" rel="noreferrer">Originalquelle öffnen</a>}
          {nutrients.length > 0 && <dl className="grid gap-x-5 sm:grid-cols-2">
            {nutrients.map(({ key, label, unit }) => (
              <div key={key} className="flex justify-between gap-2 border-b border-white/5 py-1.5">
                <dt>{label}</dt><dd className="font-medium tabular-nums text-slate-100">{values[key].toLocaleString("de-AT", { maximumFractionDigits: 6 })} {unit}</dd>
              </div>
            ))}
          </dl>}
          {missing.length > 0 && <p className="leading-relaxed text-slate-400">Keine Angabe für {missing.map(n => n.label).join(", ")}.</p>}
        </div>}
      </div>
    );
  }
  const [catalogAddonSelection, setCatalogAddonSelection] = useState({});
  const [catalogGrams, setCatalogGrams] = useState({});
  const [editingItem, setEditingItem] = useState(null);
  const { dismissed, dismiss, warning } = useFoodDismissals(showHistory);

  function gramsFor(item) {
    return catalogGrams[item.id] ?? item.yield_g ?? "";
  }

  const { data: catalogData, isLoading: catalogLoading } = useQuery({
    queryKey: ["nutrition-catalog"],
    queryFn: () => fetchJson("/nutrition/catalog"),
    // Katalog ist bereits der persistierte Stand (Firestore/Datei) — kein
    // client-seitiges Caching nötig, das nur zusätzliches Staleness-Risiko
    // schafft (siehe Food-Verlauf-Bug: gecachter Stand hinkte trotz
    // korrektem Server-Write hinterher). Immer frisch laden.
    staleTime: 0,
  });
  const catalog = catalogData?.items || [];
  const normalizeName = (n) => String(n || "").trim().toLowerCase().replace(/\s+/g, " ");
  const catalogKeys = new Set(catalog.map(i => matchKey(i.name)));
  const catalogNames = new Set(catalog.map((i) => normalizeName(i.name)));

  const { data: suppCatalogData } = useQuery({
    queryKey: ["supp-catalog"],
    queryFn: () => fetchJson("/supplements/catalog"),
    staleTime: 300_000,
  });
  const suppCatalog = suppCatalogData?.items || [];
  const catalogGroups = catalog.reduce((groups, item) => {
    const key = item.category || item.kind || "meal";
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, {});

  // Food-Verlauf ist eine Inbox, keine Chronik (die volle Log-Historie lebt
  // im Historie-Tab, HistoryView.jsx): nur die letzten ~30 geloggten Tage
  // scannen, dann rausfiltern was schon im Katalog ist (per Name-Match) oder
  // bewusst verworfen wurde — übrig bleibt nur, was tatsächlich noch eine
  // Entscheidung braucht. Kleineres Limit als HistoryView.jsx (dort 100),
  // weil hier nur der jüngste "Posteingang" relevant ist, nicht die Tiefe.
  const { data: historyData } = useQuery({
    queryKey: ["nutrition-history-inbox"],
    queryFn: () => fetchJson("/nutrition/history?limit=30"),
    staleTime: 0,
    enabled: showHistory,
  });
  const historyMeals = (historyData?.history || [])
    .flatMap((day) => (day.meals || []).map((m) => ({ ...m, _date: day.date })))
    .filter((m) => !m.catalog_id && !m.catalog_item_id && !catalogNames.has(normalizeName(m.description)) && !dismissed.has(historyKey(m)))
    .sort((a, b) => (b.logged_at || b.time || "").localeCompare(a.logged_at || a.time || ""))
    .slice(0, 20);

  const repeatHistoryMeal = useMutation({
    mutationFn: (meal) => postJson("/nutrition/log", {
      date: activeDate,
      meal: {
        ...mealDetails(meal),
        type: meal.type, description: meal.description, notes: meal.notes || "",
        kcal: meal.kcal, protein: meal.protein, carbs: meal.carbs, fat: meal.fat,
        grams: meal.grams ?? null,
        catalog_id: meal.catalog_id || meal.catalog_item_id || null,
      },
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nutrition", activeDate] });
      qc.invalidateQueries({ queryKey: ["week-logs"] });
      qc.invalidateQueries({ queryKey: ["nutrition-history"] });
      qc.invalidateQueries({ queryKey: ["nutrition-catalog"] });
    },
  });

  // Bewusste Kuratierung: der Verlauf zeigt jedes geloggte Meal ungefiltert
  // (auch mehrfach, auch Ausreißer) — der Katalog soll aber nur enthalten,
  // was der User gezielt für wiederverwendbar befindet. Deshalb kein weiterer
  // Auto-Upsert hier, sondern ein expliziter Button pro Eintrag.
  const addHistoryMealToCatalog = useMutation({
    mutationFn: (meal) => postJson("/nutrition/catalog", {
      item: catalogItemFromHistory(meal),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["nutrition-catalog"] }),
  });

  function HistoryMealCard({ meal }) {
    // Cloud upserts fold quantity and plural. Do not overwrite another portion.
    const alreadyInCatalog = catalogKeys.has(matchKey(meal.description));
    const { title, detail } = historyPortion(meal);
    return (
      <div className="rounded-2xl border border-white/5 bg-slate-950/60 p-4 hover:border-emerald-400/30 hover:bg-emerald-400/5 transition-all">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
          <div className="min-w-0">
            <div className="break-words font-bold text-slate-100">{title}</div>
            {detail && <div className="mt-1 break-words text-sm text-emerald-200">{detail}</div>}
            {meal.source === "gemini" && <div className="mt-1 text-xs text-amber-300">KI-Schätzung</div>}
            {alreadyInCatalog && <p className="mt-1 text-xs text-orange-300">Ähnliche Speise im Katalog. Bestehende Portion bleibt erhalten.</p>}
            <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              {MEAL_LABEL[meal.type] || meal.type} · {meal._date}
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-sm font-medium text-slate-400">
              <span className="text-emerald-300">{meal.kcal} kcal</span>
              <span>P {meal.protein}g</span>
              <span>C {meal.carbs}g</span>
              <span>F {meal.fat}g</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-stretch gap-1.5 sm:flex-col">
            <button type="button"
              onClick={() => repeatHistoryMeal.mutate(meal)}
              disabled={repeatHistoryMeal.isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300 transition active:scale-95 disabled:opacity-50">
              <Play className="h-3 w-3 fill-current" />
              Nochmal
            </button>
            <button type="button"
              onClick={() => !alreadyInCatalog && addHistoryMealToCatalog.mutate(meal)}
              disabled={!catalogData || addHistoryMealToCatalog.isPending || alreadyInCatalog}
              title={alreadyInCatalog ? "Bereits im Katalog" : "Zum Katalog hinzufügen"}
              className={twMerge(
                "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition active:scale-95 disabled:opacity-70",
                alreadyInCatalog
                  ? "bg-white/5 text-slate-500"
                  : "bg-orange-400 text-slate-950 hover:bg-orange-300",
              )}>
              {alreadyInCatalog ? <BookmarkCheck className="h-3 w-3" /> : <BookmarkPlus className="h-3 w-3" />}
              {alreadyInCatalog ? "Im Katalog" : "Zum Katalog"}
            </button>
            <button type="button"
              onClick={() => dismiss(meal)}
              title="Aus der Inbox entfernen (löscht nicht den Log-Eintrag)"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-slate-500 hover:bg-white/10 hover:text-slate-300 transition active:scale-95">
              <X className="h-3 w-3" />
              Verwerfen
            </button>
          </div>
        </div>
        {details(`history-${historyKey(meal)}`, meal)}
      </div>
    );
  }

  function CatalogCard({ item, compact = false }) {
    const lastUsedLabel = formatLastUsed(item.last_used_at);
    const addonIds = catalogAddonSelection[item.id] || item.default_addon_ids || [];
    const macros = mealFromCatalogItem(item, { addonIds, grams: Number(gramsFor(item)) || item.yield_g || null });

    return (
      <div key={item.id} className="group relative rounded-2xl border border-white/5 bg-slate-950/60 p-4 transition-all hover:border-orange-400/30 hover:bg-orange-400/5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="truncate font-bold text-slate-100 group-hover:text-orange-200">{item.name}</div>
              {item.use_count > 1 && (
                <span className="rounded-full border border-orange-300/20 bg-orange-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-orange-200">
                  {item.use_count}x
                </span>
              )}
            </div>
            <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              {MEAL_LABEL[item.meal_type] || item.meal_type || item.kind}
              {item.source_kind === "supplement" && <span className="ml-2 text-sky-500">[SUPP]</span>}
              {Array.isArray(item.linked_supplement_ids) && item.linked_supplement_ids.length > 0 && (
                <span className="ml-2 inline-flex items-center gap-0.5 text-violet-400" title={`Supplement wird automatisch mitgeloggt: ${item.linked_supplement_ids.join(", ")}`}>
                  <Pill className="h-2.5 w-2.5" />
                  {item.linked_supplement_ids.join(" + ")}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              <span>{renderSourceLabel(item)}</span>
              {lastUsedLabel && <span className="text-emerald-300/80">{lastUsedLabel}</span>}
            </div>
          </div>
          <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100">
            <button onClick={() => setEditingItem(item)}
              className="p-2 text-slate-500 hover:text-sky-400">
              <Pencil className="h-4 w-4" />
            </button>
            <button onClick={() => {
              if (window.confirm(`Möchtest du "${item.name}" wirklich unwiderruflich aus dem Katalog löschen?`)) {
                deleteCatalogItem.mutate(item.id);
              }
            }} className="p-2 text-slate-500 hover:text-red-400">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {item.yield_g ? (
          <div className="mt-3 flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-400">
              Menge
              <input type="number" min="1"
                value={gramsFor(item)}
                onChange={(e) => setCatalogGrams((cur) => ({ ...cur, [item.id]: e.target.value }))}
                className="w-20 rounded-lg border border-white/10 bg-slate-900/70 px-2 py-1 text-slate-100" />
              {item.unit || "g"}
            </label>
            <span className="text-[10px] text-slate-600">(gespeichert: {item.yield_g}{item.unit || "g"})</span>
          </div>
        ) : null}

        <div className="mt-3 flex gap-4 text-sm font-medium text-slate-400">
          <span className="text-orange-300">{macros.kcal == null ? "— kcal" : `${macros.kcal} kcal`}</span>
          <span>P {macros.protein == null ? "—" : `${macros.protein}g`}</span>
          <span>C {macros.carbs == null ? "—" : `${macros.carbs}g`}</span>
          <span>F {macros.fat == null ? "—" : `${macros.fat}g`}</span>
        </div>

        {details(`catalog-${item.id}`, item, macros)}
        {item.notes && <div className="mt-2 text-xs italic text-slate-500">{item.notes}</div>}

        {Array.isArray(item.addons) && item.addons.length > 0 && (
          <div className="mt-4 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">Add-ons</div>
            <div className="flex flex-wrap gap-2">
              {item.addons.map((addon) => {
                const selectedIds = catalogAddonSelection[item.id] || item.default_addon_ids || [];
                const active = selectedIds.includes(addon.id);
                return (
                  <button key={addon.id} type="button"
                    onClick={() => toggleCatalogAddon(item.id, addon.id)}
                    className={twMerge(
                      "rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition",
                      active
                        ? "border-sky-400 bg-sky-400 text-slate-950"
                        : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10",
                    )}>
                    {addon.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <button type="button"
            onClick={() => logCatalogItem.mutate({
              item,
              addonIds,
              grams: Number(gramsFor(item)) || item.yield_g || null,
            })}
            disabled={logCatalogItem.isPending}
            className={twMerge(
              "inline-flex items-center justify-center gap-2 rounded-xl bg-orange-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-300 transition active:scale-95 disabled:opacity-50",
              compact ? "w-full" : "flex-1",
            )}>
            <Play className="h-3.5 w-3.5 fill-current" />
            Wieder loggen
          </button>
        </div>
      </div>
    );
  }

  function toggleCatalogAddon(itemId, addonId) {
    setCatalogAddonSelection((cur) => {
      const ids = new Set(cur[itemId] || []);
      if (ids.has(addonId)) ids.delete(addonId); else ids.add(addonId);
      return { ...cur, [itemId]: Array.from(ids) };
    });
  }

  const logCatalogItem = useMutation({
    mutationFn: async ({ item, addonIds = [], grams }) => {
      // 1. Meal loggen. Makros inkl. Add-ons stehen schon im Body, damit der
      // lokale Server und die Cloud dieselbe Portion schreiben.
      await postJson("/nutrition/log", {
        date: activeDate,
        meal: mealFromCatalogItem(item, { addonIds, grams }),
      });

      // 2. Verknüpfte Supplemente automatisch mitloggen
      const linkedIds = item.linked_supplement_ids || [];
      for (const suppId of linkedIds) {
        const suppEntry = suppCatalog.find((s) => s.id === suppId);
        if (!suppEntry) continue;
        await postJson("/supplements/log", {
          date: activeDate,
          intake: {
            supplement_id: suppEntry.id,
            dose: suppEntry.default_dose ?? 0,
            unit: suppEntry.unit || "g",
            time_of_day: suppEntry.default_time_of_day || "morning",
            notes: `Auto via Meal-Katalog: ${item.name}`,
          },
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nutrition", activeDate] });
      qc.invalidateQueries({ queryKey: ["week-logs"] });
      qc.invalidateQueries({ queryKey: ["supp-log", activeDate] });
      qc.invalidateQueries({ queryKey: ["supp-stats", activeDate] });
    },
  });

  const deleteCatalogItem = useMutation({
    mutationFn: (id) => deleteJson(`/nutrition/catalog/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["nutrition-catalog"] }),
  });

  return (
    <>
      {showHistory && warning && <p role="alert" className="mb-3 text-sm text-amber-300">{warning}</p>}
      {showHistory && historyMeals.length > 0 && (
        <div className="mb-6 rounded-3xl border border-emerald-400/15 bg-emerald-400/5 p-6 shadow-glow">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300">
                <UtensilsCrossed className="h-4 w-4" />
                Food-Verlauf
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-100">Noch nicht kuratiert</h2>
              <p className="mt-2 text-sm text-slate-400">Verwerfen blendet nur diesen Eintrag aus. Die Mahlzeit bleibt in der Historie.</p>
            </div>
            <span className="rounded-full border border-white/10 bg-slate-950/70 px-4 py-1.5 text-sm font-medium text-slate-400">
              {historyMeals.length} offen
            </span>
          </div>
          <div className="grid gap-3 xl:grid-cols-2">
            {historyMeals.map((meal) => <HistoryMealCard key={historyKey(meal)} meal={meal} />)}
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-orange-400/15 bg-orange-400/5 p-6 shadow-glow">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-orange-300">
              <UtensilsCrossed className="h-4 w-4" />
              Katalog
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-100">Gerichte-Katalog</h2>
          </div>
          <span className="rounded-full border border-white/10 bg-slate-950/70 px-4 py-1.5 text-sm font-medium text-slate-400">
            {catalog.length === 1 ? "1 Eintrag" : `${catalog.length} Einträge`}
          </span>
        </div>

        <div className="space-y-8 overflow-auto max-h-[800px] pr-2 custom-scrollbar">
          {catalog.length === 0 && catalogLoading ? (
            <p className="p-8 text-center text-sm text-slate-500" role="status">Katalog lädt …</p>
          ) : catalog.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-slate-950/40 p-8 text-center">
              <p className="text-sm font-semibold text-slate-300">Dein Katalog ist noch leer.</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                Hier sammelst du Gerichte, die du öfter isst, und loggst sie mit einem Tap. Trage zuerst eine Mahlzeit ein — geloggte Mahlzeiten kannst du anschließend mit „Zum Katalog“ übernehmen.
              </p>
              {setActiveTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab("log")}
                  className="mt-5 rounded-full bg-orange-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-orange-300"
                >
                  Erste Mahlzeit loggen
                </button>
              )}
            </div>
          ) : (
            Object.entries(catalogGroups).map(([groupKey, items]) => (
              <section key={groupKey} className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                    {CATEGORY_LABELS[groupKey] || groupKey}
                  </h4>
                  <span className="text-[10px] text-slate-600 font-bold">{items.length}</span>
                </div>
                <div className="grid gap-3">
                  {items.map((item) => <CatalogCard key={item.id} item={item} />)}
                </div>
              </section>
            ))
          )}
        </div>

        <CatalogItemEditor
          item={editingItem}
          open={!!editingItem}
          onOpenChange={(open) => !open && setEditingItem(null)}
        />
      </div>
    </>
  );
}
