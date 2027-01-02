import CatalogSuggestions from "../../components/CatalogSuggestions.jsx";
import { isCloudRuntime } from "../../lib/cloudEnv.js";
import { normalizeMealMacros, mealMacrosAreValid } from "../../lib/mealMacros.js";
import { mealDetails, scaleMeal, rebaseMealPortion } from "../../lib/mealDetails.js";
import { useEffect, useReducer, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NotebookPen, UtensilsCrossed, Pencil, Sparkles, AlertTriangle, RefreshCw, Check, X, ScanSearch, Clock, AlignJustify, LayoutGrid, GitCommitVertical, History } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { postJson, patchJson } from "@api";
import { patchNutritionDay, reloadNutritionDay } from "../../lib/optimisticMeal.js";
import { syncPotAfterMealChange } from "../../hooks/usePots.js";
import { useAiMealLogger } from "../../hooks/useAiMealLogger.js";
import { useSettings } from "../../store.js";
import FoodSearch from "../../components/FoodSearch.jsx";
import FiberTendencyPill from "../../components/FiberTendencyPill.jsx";
import { Spinner } from "../../components/ui.jsx";
import ScannerModal from "./components/ScannerModal.jsx";
import MealListMinimal from "./components/MealListMinimal.jsx";
import MealListDashboard from "./components/MealListDashboard.jsx";
import MealListTimeline from "./components/MealListTimeline.jsx";
import { computeMacroGoals } from "../Settings/GoalsSection.jsx";
import { Camera, RotateCcw } from "lucide-react";
import { sumMetric, sumCompleteMetric, formatMetric, formatMealMetric } from "../../../shared/utils/utils.js";
import { useWeekLogs } from "../../hooks/weekLogs.js";
import { shiftCalendarDay } from "../../lib/calendarDay.js";
import { reuseMealAsDraft } from "../../lib/mealReuse.js";
import { withComponentAmount } from "../../lib/portionScaling.js";
import { consumeNotificationIntent } from "../../lib/notification-intents.js";
import { missingMealMacros } from "../../lib/mealMacros.js";
import { buildMealSavePlan } from "../../lib/mealSavePlan.js";
import { nowHHMM, emptyForm, hhmmFromISO } from "../../lib/mealForm.js";
import { checkJournalAgainstLog } from "../../lib/journalCheckAi.js";
import { AI_ENABLED } from "../../lib/aiAvailability.js";
import { canSaveNote, createNoteEditor, noteSavePayload, reduceNoteEditor } from "../../lib/noteEditor.js";

const NOTE_DRAFTS_KEY = "fuel:note-drafts:v1";

function readNoteDrafts() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(NOTE_DRAFTS_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeNoteDrafts(drafts) {
  try { sessionStorage.setItem(NOTE_DRAFTS_KEY, JSON.stringify(drafts || {})); } catch { /* Entwurf bleibt im Speicher dieser Ansicht. */ }
}

const LOG_VIEW_MODES = [
  { value: "minimal", label: "Liste", icon: AlignJustify },
  { value: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { value: "timeline", label: "Timeline", icon: GitCommitVertical },
];
const MICROS_DRILLDOWN_KEY = "fuel:micros-entry-focus";

const MEAL_TYPES = [
  { value: "breakfast", label: "Frühstück" },
  { value: "lunch",     label: "Mittagessen" },
  { value: "dinner",    label: "Abendessen" },
  { value: "snack",     label: "Snack" },
];

const MEAL_LABEL = Object.fromEntries(MEAL_TYPES.map(({ value, label }) => [value, label]));

const inputCls = "w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-100";

// HH:MM in lokaler Zeit — Basis für die Zeitwahl im Formular. Meals wurden
// bisher serverseitig immer mit "jetzt" gestempelt, unabhängig davon wann
// tatsächlich gegessen wurde (bricht die Fastenfenster-Erkennung, wenn
// nachträglich geloggt wird) — dieses Feld macht die echte Essenszeit
// editierbar, mit "jetzt" nur als Default, nicht als Zwang.
function Field({ label, children }) {
  return (
    <label className="grid gap-2 text-sm text-slate-300">
      <span className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</span>
      {children}
    </label>
  );
}

// `mode` (optional): erzwingt eine Ansicht (Tab-Pills "Log-Dashboard"/"Timeline")
// und blendet den Ansichten-Umschalter aus; ohne Prop gilt die gespeicherte Einstellung.
export default function LogView({ date, nutrition, notes, journal, mode }) {
  const qc = useQueryClient();
  const { kcal_goal, protein_goal, carb_ratio, log_view_mode: stored_view_mode, setSetting } = useSettings();
  const log_view_mode = mode || stored_view_mode;
  const notesSource = notes ?? journal;
  const [editor, dispatchNotes] = useReducer(reduceNoteEditor, date, (initialDate) => createNoteEditor(initialDate, readNoteDrafts()));
  const text = editor.text;
  const notesReady = editor.loadedDate === date && editor.textDate === date;
  const [loading, setLoading] = useState(false);
  
  // Food Form State
  const [form, setForm] = useState(emptyForm);
  // Referenz-Makros aus dem letzten Scan (ScannerModal), damit "Gewicht (g)"
  // korrigieren die Makros proportional mitzieht. Vorher: Foto-Analyse
  // schätzte z.B. 100g, das Gewicht-Feld war rein kosmetisch (nur Katalog-
  // Metadaten) — beim Korrigieren auf die tatsächliche Packungsangabe (z.B.
  // 178g) blieben kcal/Protein/Carbs/Fett unverändert stehen (2026-07-30
  // gemeldet). null = kein aktiver Scan-Bezug, Gewicht-Feld bleibt wie vorher
  // rein deskriptiv.
  const [scanBaseline, setScanBaseline] = useState(null); // { grams, kcal, protein, carbs, fat }
  const [moveDate, setMoveDate] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [journalSuggestions, setJournalSuggestions] = useState([]);
  const [journalCheckLoading, setJournalCheckLoading] = useState(false);
  const [journalCheckError, setJournalCheckError] = useState("");
  const notesRef = useRef(null);

  const isEditing = Boolean(form.id);
  const validMacros = mealMacrosAreValid(form);
  const incompleteMacros = ["kcal", "protein", "carbs", "fat"].some((key) => form[key] === "" || form[key] == null || !Number.isFinite(Number(form[key])) || Number(form[key]) < 0);
  const meals = nutrition?.meals || [];
  const cloud = isCloudRuntime();
  // Vortag für "Vom Vortag übernehmen" (#78) — eigene Woche, falls date ein Montag ist.
  const prevDay = shiftCalendarDay(date, -1);
  const weekLogs = useWeekLogs(prevDay || date);
  const prevMeals = (prevDay && weekLogs.data?.[prevDay]?.meals) || [];

  const {
    text: aiText, setText: setAiText, catalogItems, loading: aiLoading, error: aiError,
    submit: handleAiLog, pendingEntries: pendingAiEntries, reanalyzePending,
    analyzingEntryId: analyzingAiEntryId,
  } = useAiMealLogger(date);

  useEffect(() => {
    dispatchNotes({ type: "date", date, drafts: readNoteDrafts() });
  }, [date]);

  useEffect(() => {
    writeNoteDrafts(editor.drafts);
  }, [editor.drafts]);

  useEffect(() => {
    if (typeof notesSource !== "string") return;
    dispatchNotes({ type: "notes", date, content: notesSource });
  }, [date, notesSource]);

  useEffect(() => {
    const applyIntent = (payload) => {
      if (!payload || payload.intent !== "journal.quick-entry") return;
      if (payload.draft) dispatchNotes({ type: "intent", draft: payload.draft });
      requestAnimationFrame(() => notesRef.current?.focus());
    };

    applyIntent(consumeNotificationIntent("journal.quick-entry"));
    const onIntent = (event) => applyIntent(event.detail);
    window.addEventListener("fuel-notification-intent", onIntent);
    return () => window.removeEventListener("fuel-notification-intent", onIntent);
  }, []);

  const handleNotesSave = async (event) => {
    event?.preventDefault();
    const payload = noteSavePayload(editor);
    if (!payload) return;
    const token = (editor.saveToken || 0) + 1;
    dispatchNotes({ type: "save" });
    setLoading(true);
    try {
      await postJson("/nutrition/notes", payload);
      dispatchNotes({ type: "saved", date: payload.date, content: payload.content, token });
      qc.invalidateQueries({ queryKey: ["notes", payload.date] });
    } catch (err) {
      dispatchNotes({ type: "save-error", date: payload.date, token, message: err.message || "Die Notiz konnte nicht gespeichert werden." });
    } finally {
      setLoading(false);
    }
  };

  const handleJournalCheck = async () => {
    if (!text.trim()) return;
    setJournalCheckLoading(true);
    setJournalCheckError("");
    try {
      const missing = await checkJournalAgainstLog(text, meals);
      setJournalSuggestions(missing);
    } catch (err) {
      console.error("Journal check error:", err);
      setJournalCheckError(err.message || "Abgleich fehlgeschlagen.");
    } finally {
      setJournalCheckLoading(false);
    }
  };

  const acceptJournalSuggestion = useMutation({
    mutationFn: (item) => postJson("/nutrition/log", {
      date,
      meal: {
        type: "snack",
        description: item.name,
        notes: "aus Journal-Abgleich übernommen",
        kcal: item.kcal || 0,
        protein: item.protein || 0,
        carbs: item.carbs || 0,
        fat: item.fat || 0,
      },
    }),
    onSuccess: (_data, item) => {
      qc.invalidateQueries({ queryKey: ["nutrition", date] });
      qc.invalidateQueries({ queryKey: ["nutrition-catalog"] });
      setJournalSuggestions((prev) => prev.filter((s) => s !== item));
    },
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Skaliert kcal/protein/carbs/fat proportional mit, wenn eine Scan-Referenz
  // existiert (siehe scanBaseline oben) — sonst reines Textfeld wie vorher.
  const setGrams = (e) => {
    const newGrams = e.target.value;
    if (!newGrams && scanBaseline) setScanBaseline(rebaseMealPortion(form) || scanBaseline);
    setForm((f) => {
      if (!scanBaseline || !rebaseMealPortion({ ...f, grams: newGrams }) || !newGrams || Number(newGrams) <= 0) {
        return { ...f, grams: newGrams };
      }
      const factor = Number(newGrams) / scanBaseline.grams;
      const scaled = scaleMeal(scanBaseline, factor);
      return { ...f, ...mealDetails(scaled), kcal: scaled.kcal, protein: scaled.protein, carbs: scaled.carbs, fat: scaled.fat, grams: newGrams };
    });
  };
  const setMacro = (key, value) => {
    const next = { ...form, [key]: value };
    setForm(next);
    if (scanBaseline) setScanBaseline(rebaseMealPortion({ ...next, grams: next.grams || scanBaseline.grams }) || scanBaseline);
  };
  const cancelEdit = () => { setForm(emptyForm()); setScanBaseline(null); setMoveDate(""); };

  function loadForEdit(meal) {
    setScanBaseline(meal.grams ? { ...meal } : null);
    setForm({ ...mealDetails(meal), id: meal.id, type: meal.type, description: meal.description,
      notes: meal.notes || "", kcal: meal.kcal, protein: meal.protein,
      carbs: meal.carbs, fat: meal.fat, grams: meal.grams || "",
      time: hhmmFromISO(meal.time || meal.logged_at) });
    setMoveDate("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    if (!nutrition) return;
    let target;
    try { target = JSON.parse(sessionStorage.getItem(MICROS_DRILLDOWN_KEY) || "null"); } catch { return; }
    if (target?.kind !== "meal" || target.date !== date || !target.entryId) return;
    if (qc.getQueryState(["nutrition", date])?.fetchStatus === "fetching") return;
    sessionStorage.removeItem(MICROS_DRILLDOWN_KEY);
    const meal = meals.find((item) => item.id === target.entryId);
    if (meal) loadForEdit(meal);
  }, [date, nutrition, meals, qc]);

  function buildSavePlan() {
    return buildMealSavePlan({ form, date, moveDate });
  }

  const saveMeal = useMutation({
    mutationFn: (plan) => (plan.edit ? patchJson("/nutrition/log", plan.body) : postJson("/nutrition/log", plan.body)),
    onMutate: async (plan) => { if (plan.optimistic) await patchNutritionDay(qc, date, plan.optimistic); },
    onError: () => reloadNutritionDay(qc, date),
    onSuccess: (_, plan) => {
      // Topf-Mahlzeit auf einen anderen Tag verschoben → Tageseintrag im Topf mitverlegen.
      const orig = plan.edit && plan.body.new_date ? meals.find((m) => m.id === plan.body.meal_id) : null;
      if (orig?.pot_id) syncPotAfterMealChange(qc, { potId: orig.pot_id, date, mealId: orig.id, moveTo: plan.body.new_date });
      qc.invalidateQueries({ queryKey: ["nutrition", date] });
      if (moveDate) qc.invalidateQueries({ queryKey: ["nutrition", moveDate] });
      qc.invalidateQueries({ queryKey: ["week-logs"] });
      qc.invalidateQueries({ queryKey: ["nutrition-history"] });
      qc.invalidateQueries({ queryKey: ["nutrition-catalog"] });
      setForm(emptyForm());
      setScanBaseline(null);
      setMoveDate("");
    },
  });

  const saveCatalog = useMutation({
    mutationFn: () => postJson("/nutrition/catalog", { 
      item: {
        ...mealDetails(form),
        kind: "meal",
        category: "meal",
        name: form.description.trim(),
        description: form.description.trim(),
        meal_type: form.type,
        notes: form.notes,
        ...normalizeMealMacros(form),
        yield_g: Number(form.grams) || null,
        source: form.source || "manual",
      }
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["nutrition-catalog"] }),
  });

  const deleteMeal = useMutation({
    mutationFn: (id) => postJson("/nutrition/log", { date, delete_meal_id: id }),
    onMutate: async (id) => {
      const potId = meals.find((m) => m.id === id)?.pot_id || null;
      await patchNutritionDay(qc, date, { delete_meal_id: id });
      return { potId };
    },
    onError: () => reloadNutritionDay(qc, date),
    onSuccess: (_, id, ctx) => {
      // Topf-Mahlzeit gelöscht → Tageseintrag im Topf freigeben, sonst zeigt der Topf weiter "gegessen".
      if (ctx?.potId) syncPotAfterMealChange(qc, { potId: ctx.potId, date, mealId: id });
      qc.invalidateQueries({ queryKey: ["nutrition", date] });
      qc.invalidateQueries({ queryKey: ["week-logs"] });
      qc.invalidateQueries({ queryKey: ["nutrition-history"] });
      if (isEditing) setForm(emptyForm());
    },
  });

  // Undo fürs Löschen: Eintrag bleibt 6s lang rückgängig (optimistisches Delete
  // plus re-post mit derselben ID — siehe undoDelete).
  const [undoMeal, setUndoMeal] = useState(null);
  const undoTimer = useRef(null);
  const handleDelete = (id) => {
    const m = meals.find((x) => x.id === id);
    deleteMeal.mutate(id);
    if (m) {
      setUndoMeal(m);
      clearTimeout(undoTimer.current);
      undoTimer.current = setTimeout(() => setUndoMeal(null), 6000);
    }
  };
  const undoDeleteBody = (m) => ({
    ...mealDetails(m),
    id: m.id, logged_at: m.logged_at, type: m.type,
    description: m.description, notes: m.notes || "",
    kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat,
    grams: m.grams ?? null, catalog_item_id: m.catalog_item_id || null,
  });
  const undoDelete = useMutation({
    mutationFn: (meal) => postJson("/nutrition/log", { date, meal: undoDeleteBody(meal) }),
    onMutate: (meal) => patchNutritionDay(qc, date, { meal: undoDeleteBody(meal) }),
    onError: () => reloadNutritionDay(qc, date),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nutrition", date] });
      qc.invalidateQueries({ queryKey: ["week-logs"] });
      qc.invalidateQueries({ queryKey: ["nutrition-history"] });
      setUndoMeal(null);
    },
  });
  const undoToast = undoMeal ? (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/95 px-4 py-3 shadow-xl backdrop-blur">
      <span className="text-sm text-slate-200">Eintrag gelöscht</span>
      <button onClick={() => undoDelete.mutate(undoMeal)} disabled={undoDelete.isPending}
        className="rounded-xl bg-orange-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-orange-300 disabled:opacity-50">
        Rückgängig
      </button>
      <button onClick={() => setUndoMeal(null)} aria-label="Schließen" className="rounded-lg p-1 text-slate-500 transition hover:text-slate-200">
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  // "Nochmal loggen" — legt denselben Eintrag ein weiteres Mal an, ohne
  // erneut Text eintippen oder durch den AI Logger zu müssen. Löst den Fall
  // "3x dasselbe Getränk" direkt über einen Klick pro Wiederholung.
  const repeatMealBody = (meal) => ({
    ...mealDetails(meal),
    id: meal.repeat_id, logged_at: meal.repeat_at,
    type: meal.type, description: meal.description, notes: meal.notes || "",
    kcal: meal.kcal, protein: meal.protein, carbs: meal.carbs, fat: meal.fat,
    grams: meal.grams ?? null, catalog_item_id: meal.catalog_item_id || null,
  });
  const repeatMeal = useMutation({
    mutationFn: (meal) => postJson("/nutrition/log", { date, meal: repeatMealBody(meal) }),
    onMutate: (meal) => patchNutritionDay(qc, date, { meal: repeatMealBody(meal) }),
    onError: () => reloadNutritionDay(qc, date),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nutrition", date] });
      qc.invalidateQueries({ queryKey: ["week-logs"] });
      qc.invalidateQueries({ queryKey: ["nutrition-history"] });
      qc.invalidateQueries({ queryKey: ["nutrition-catalog"] });
    },
  });
  // ID und Zeitpunkt des Duplikats vorab festlegen (variables.id bleibt die Quell-ID für repeatPendingId)
  const repeat = (meal) => repeatMeal.mutate({ ...meal, repeat_id: crypto.randomUUID(), repeat_at: new Date().toISOString() });

  // Meal Reuse (#78): Mahlzeit vom Vortag als Entwurf für heute laden —
  // eigene ID erst beim expliziten Speichern, Original bleibt unverändert.
  const reuseFromPreviousDay = (meal) => {
    const draft = reuseMealAsDraft(meal);
    setScanBaseline(draft.baseline);
    setForm(draft.form);
    setMoveDate("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Portion Scaling (#79): Menge einer einzelnen Zutat ändern — nur diese
  // Zutat skaliert proportional, Makros werden neu aggregiert, der Rest bleibt.
  const setComponentAmount = (index, value) => {
    try {
      const next = withComponentAmount(form, index, value);
      setForm(next);
      setScanBaseline(rebaseMealPortion(next) || (next.grams ? { ...next } : null));
    } catch { /* ungültige Menge wird nicht übernommen */ }
  };

  const totals = {
    kcal: missingMealMacros(meals).kcal ? null : sumMetric(meals, "kcal"),
    protein: missingMealMacros(meals).protein ? null : sumMetric(meals, "protein"),
    carbs: missingMealMacros(meals).carbs ? null : sumMetric(meals, "carbs"),
    fat: missingMealMacros(meals).fat ? null : sumMetric(meals, "fat"),
  };
  const goals = { kcal_goal, protein_goal, ...computeMacroGoals({ kcal_goal, protein_goal, carb_ratio }) };

  // Umschalter steuert nicht nur die Meal-Liste, sondern die gesamte
  // Spaltenstruktur des Tabs (siehe LOG_VIEW_MODES-Verzweigung unten).
  const viewSwitcher = mode ? null : (
    <div className="flex gap-1 rounded-full border border-white/10 bg-slate-950/50 p-1">
      {LOG_VIEW_MODES.map(({ value, label, icon: Icon }) => (
        <button key={value}
          onClick={() => setSetting("log_view_mode", value)}
          aria-pressed={log_view_mode === value}
          className={twMerge(
            "flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition",
            log_view_mode === value ? "bg-orange-400 text-slate-950" : "text-slate-400 hover:text-slate-200"
          )}>
          <Icon className="h-3.5 w-3.5" />
          {label}
        </button>
      ))}
    </div>
  );

  const loggingBlock = (
    <>
      {/* Store-Build: keine KI — Barcode (Open Food Facts) statt AI Logger */}
      {!AI_ENABLED && (
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur shadow-glow">
          <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
            <ScanSearch className="h-5 w-5 text-sky-300" />
            Barcode scannen
          </h2>
          <p className="mb-4 text-sm text-slate-400">Produkt per Barcode nachschlagen, oder unten im Katalog suchen bzw. die Mahlzeit von Hand eintragen.</p>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-sky-300 py-3 font-bold text-slate-950 hover:bg-sky-200 transition-colors shadow-lg active:scale-[0.98]"
          >
            <Camera className="h-5 w-5" />
            Barcode scannen
          </button>
        </div>
      )}
      {AI_ENABLED && (
        <>
      <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur shadow-glow">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-300" />
              AI Logger
            </h2>
            <form onSubmit={handleAiLog}>
              <textarea
                className={inputCls + " min-h-24 focus:ring-2 focus:ring-sky-400/50 outline-none transition-all"}
                placeholder="Was hast du gegessen? z.B. '200g Skyr mit Beeren'"
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
              />
              <CatalogSuggestions text={aiText} items={catalogItems} onPick={setAiText} disabled={aiLoading} />
              <div className="flex gap-2 mt-4">
                <button
                  type="submit"
                  disabled={aiLoading || !aiText.trim()}
                  className="flex-1 bg-sky-300 text-slate-950 rounded-full py-3 font-bold disabled:opacity-50 hover:bg-sky-200 transition-colors shadow-lg active:scale-[0.98]"
                >
                  {aiLoading ? "Verarbeite..." : "Loggen"}
                </button>
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="bg-slate-800 text-sky-400 rounded-full px-5 flex items-center justify-center hover:bg-slate-700 transition-colors shadow-lg active:scale-[0.98] border border-white/10"
                  title="Foto / Barcode scannen"
                  aria-label="Foto / Barcode scannen"
                >
                  <Camera className="h-5 w-5" />
                </button>
              </div>
              {aiError && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                  <span>{aiError}</span>
                  {aiText.trim() && (
                    <button
                      type="button"
                      onClick={() => handleAiLog()}
                      className="flex shrink-0 items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/30 transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Erneut versuchen
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>
        
        </>
      )}

        {scannerOpen && (
          <ScannerModal
            key={date}
            date={date}
            onClose={() => setScannerOpen(false)}
            onResult={(res) => {
              setForm(f => ({
                ...emptyForm(),
                ...mealDetails(res),
                description: res.description,
                kcal: res.kcal ?? "",
                protein: res.protein ?? "",
                carbs: res.carbs ?? "",
                fat: res.fat ?? "",
                grams: res.grams || "",
              }));
              // Nur setzen wenn die Analyse eine Mengenangabe mitliefert —
              // sonst bleibt das Gewicht-Feld wie vorher rein deskriptiv.
              setScanBaseline(res.grams
                ? { ...res }
                : null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {!isEditing && (
          <FoodSearch
            onSelect={({ description, kcal, protein, carbs, fat }) =>
              { setScanBaseline(null); setForm((f) => ({ ...emptyForm(), type: f.type, description, kcal, protein, carbs, fat })); }
            }
          />
        )}

        {/* Manuelles Log-Formular */}
        <div className={twMerge(
          "rounded-3xl border p-5 space-y-4 transition-all duration-300",
          isEditing ? "border-orange-400 shadow-[0_0_20px_rgba(251,146,60,0.2)] bg-orange-400/5 ring-1 ring-orange-400/20" : "border-white/10 bg-white/5 backdrop-blur"
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isEditing ? <Pencil className="h-4 w-4 text-orange-400" /> : <UtensilsCrossed className="h-4 w-4 text-slate-400" />}
              <h3 className={twMerge("text-sm font-semibold uppercase tracking-widest", isEditing ? "text-orange-400" : "text-slate-400")}>
                {isEditing ? "Eintrag bearbeiten" : "Mahlzeit loggen"}
              </h3>
            </div>
            {isEditing && (
              <button onClick={cancelEdit} className="text-xs font-medium text-slate-500 hover:text-slate-300 transition-colors bg-white/5 px-2 py-1 rounded-md">
                Abbrechen
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Mahlzeit">
              <select className={inputCls} value={form.type} onChange={set("type")}>
                {MEAL_TYPES.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
            {isEditing && (
              <Field label="Datum verschieben">
                <input type="date" className={inputCls} value={moveDate} onChange={(e) => setMoveDate(e.target.value)} />
              </Field>
            )}
          </div>

          <Field label="Uhrzeit">
            <div className="flex flex-wrap items-center gap-2">
              <Clock className="h-4 w-4 text-slate-500 shrink-0" />
              <input type="time" className={twMerge(inputCls, "w-auto")} value={form.time} onChange={set("time")} />
              <div className="flex flex-wrap gap-1.5">
                {[
                  ["Jetzt", 0],
                  ["-30m", -30],
                  ["-1h", -60],
                  ["-2h", -120],
                  ["-3h", -180],
                ].map(([label, deltaMin]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      const base = deltaMin === 0 ? new Date() : new Date(`${date}T${form.time || nowHHMM()}:00`);
                      if (deltaMin !== 0) base.setMinutes(base.getMinutes() + deltaMin);
                      setForm((f) => ({ ...f, time: `${String(base.getHours()).padStart(2, "0")}:${String(base.getMinutes()).padStart(2, "0")}` }));
                    }}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 transition hover:bg-white/10"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </Field>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="Beschreibung">
              <input className={inputCls} placeholder="Mahlzeit…" value={form.description} onChange={set("description")} />
            </Field>
            <Field label="Gewicht (g)">
              <input type="number" min="0" className={twMerge(inputCls, "sm:w-28", scanBaseline && incompleteMacros && "opacity-50")} placeholder="optional" value={form.grams} onChange={setGrams} disabled={Boolean(scanBaseline && incompleteMacros)} />
            </Field>
          </div>

          <details className="group rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3" defaultOpen={isEditing || ["kcal", "protein", "carbs", "fat"].some((k) => form[k] != null && form[k] !== "")}>
            <summary className="cursor-pointer list-none text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 group-open:text-orange-300">
              Nährwerte bearbeiten
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["kcal", "kcal"], ["protein", "Prot g"], ["carbs", "Carb g"], ["fat", "Fett g"]].map(([k, lbl]) => (
              <div key={k} className="grid gap-2 text-sm text-slate-300">
                <label htmlFor={`meal-macro-${k}`} className="text-xs uppercase tracking-[0.18em] text-slate-400">{lbl}</label>
                <input id={`meal-macro-${k}`} type="number" min="0" className={inputCls} value={form[k] ?? ""}
                  onChange={(e) => setMacro(k, e.target.value)} />
                <label className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                  <input type="checkbox" checked={Array.isArray(form.estimated_fields) && form.estimated_fields.includes(k)}
                    disabled={form[k] == null || form[k] === ""}
                    onChange={(event) => setForm((current) => ({ ...current, estimated_fields: event.target.checked
                      ? [...new Set([...(current.estimated_fields || []), k])]
                      : (current.estimated_fields || []).filter((field) => field !== k) }))} />
                  geschätzt
                </label>
              </div>
            ))}
            </div>
          </details>
          {!validMacros && <p role="alert" className="text-xs text-amber-300">Nährwerte müssen gültige, nicht negative Zahlen sein.</p>}
          <p className="text-xs text-slate-500">Leere Nährwertfelder bleiben unbekannt; 0 steht für einen bekannten Nullwert.</p>
          {scanBaseline && rebaseMealPortion(form) && (
            <p className="text-xs text-emerald-400">
              Portionsreferenz aktiv ({scanBaseline.grams} g) — Gewicht ändern skaliert Nährwerte und Zutaten automatisch mit.
            </p>
          )}
          {scanBaseline && !rebaseMealPortion(form) && (
            <p className="text-xs text-amber-300">Für die Portionsskalierung bitte Gewicht und alle Makrowerte vollständig eingeben.</p>
          )}
          {form.grams && !scanBaseline && (
            <p className="text-xs text-slate-500">
              Für Katalog+ gespeichert als {form.grams}g-Portion — beim erneuten Loggen aus dem Katalog später anpassbar.
            </p>
          )}

          {/* Portion Scaling (#79): Zutaten einzeln skalieren — nur die geänderte
              Zutat rechnet ihre Nährwerte proportional mit, fehlende Werte bleiben unbekannt. */}
          {Array.isArray(form.components) && form.components.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Zutaten</p>
              <div className="mt-3 space-y-2">
                {form.components.map((c, i) => (
                  <div key={`${c.name}-${i}`} className="flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate text-slate-200">{c.name}</span>
                    <input
                      type="number" min="0" step="any"
                      aria-label={`Menge ${c.name} in Gramm`}
                      className="w-24 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1.5 text-right text-slate-100"
                      value={c.amount_g ?? ""}
                      onChange={(e) => setComponentAmount(i, e.target.value)}
                    />
                    <span className="w-6 text-xs text-slate-500">g</span>
                    <span className="w-20 text-right text-xs tabular-nums text-slate-400">
                      {c.kcal != null ? `${formatMetric(c.kcal)} kcal` : "kcal ?"}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Menge ändern skaliert die Nährwerte dieser Zutat proportional — andere Zutaten bleiben gleich.</p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button onClick={() => saveMeal.mutate(buildSavePlan())} disabled={saveMeal.isPending || !form.description.trim() || !validMacros}
              className={twMerge("w-full rounded-2xl py-4 font-bold transition shadow-lg",
                saveMeal.isPending || !form.description.trim() || !validMacros
                  ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                  : "bg-orange-400 text-slate-950 hover:bg-orange-300 active:scale-[0.98]"
              )}>
              {saveMeal.isPending ? "Speichert…" : isEditing ? "Änderungen speichern" : "Mahlzeit loggen"}
            </button>
            <button
              onClick={() => saveCatalog.mutate()}
              disabled={saveCatalog.isPending || !form.description.trim() || !validMacros}
              className={twMerge(
                "w-full rounded-2xl border py-4 font-bold transition border-white/10 bg-white/5 text-slate-200 hover:bg-white/10",
                (saveCatalog.isPending || !form.description.trim() || !validMacros) && "opacity-50 cursor-not-allowed"
              )}
            >
              Katalog+
            </button>
          </div>
        </div>
    </>
  );

  const mealListInner = meals.length === 0 ? (
    <div className="py-8 text-center text-sm text-slate-500">
      Noch keine Mahlzeit heute geloggt.
    </div>
  ) : log_view_mode === "dashboard" ? (
    <MealListDashboard
      meals={meals}
      mealLabel={MEAL_LABEL}
      formId={form.id}
      onRepeat={repeat}
      onEdit={loadForEdit}
      onDelete={handleDelete}
      repeatPendingId={repeatMeal.isPending ? repeatMeal.variables?.id : null}
      totals={totals}
      goals={goals}
      getTime={(m) => hhmmFromISO(m.time || m.logged_at)}
      showTotals={false}
    />
  ) : log_view_mode === "timeline" ? (
    <MealListTimeline
      meals={meals}
      mealLabel={MEAL_LABEL}
      formId={form.id}
      onRepeat={repeat}
      onEdit={loadForEdit}
      onDelete={handleDelete}
      repeatPendingId={repeatMeal.isPending ? repeatMeal.variables?.id : null}
      getTime={(m) => hhmmFromISO(m.time || m.logged_at)}
      nowLabel={nowHHMM()}
    />
  ) : (
    <>
      <div className="mb-2 text-xs text-slate-400 text-right">
        <span className="font-bold text-orange-300">{formatMetric(sumCompleteMetric(meals, "kcal"))} kcal</span>
        <div className="mt-0.5 space-x-2">
          <span className="text-emerald-300">P {formatMetric(sumCompleteMetric(meals, "protein"))}g</span>
          <span className="text-sky-300">C {formatMetric(sumCompleteMetric(meals, "carbs"))}g</span>
          <span className="text-violet-300">F {formatMetric(sumCompleteMetric(meals, "fat"))}g</span>
        </div>
      </div>
      <MealListMinimal
                  meals={meals}
                  mealLabel={MEAL_LABEL}
                  formId={form.id}
                  onRepeat={repeat}
                  onEdit={loadForEdit}
                  onDelete={handleDelete}
        repeatPendingId={repeatMeal.isPending ? repeatMeal.variables?.id : null}
      />
    </>
  );

  // Meal Reuse (#78): Panel mit den gestrigen Mahlzeiten. Nur sichtbar, wenn
  // gestern etwas geloggt wurde — sonst kein Panel, kein Fehler.
  const reuseBlock = prevMeals.length > 0 ? (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-slate-400">
        <History className="h-4 w-4" />
        Vom Vortag übernehmen ({prevDay})
      </h3>
      <p className="mb-3 text-xs text-slate-500">Wird als Entwurf für heute geladen — anpassen und speichern, das Original bleibt unverändert.</p>
      <div className="flex flex-wrap gap-2">
        {prevMeals.map((m) => (
          <button key={m.id} type="button" onClick={() => reuseFromPreviousDay(m)}
            title={`${m.description} vom Vortag übernehmen`}
            className="rounded-2xl border border-white/10 bg-slate-950/50 px-3.5 py-2 text-left transition hover:border-orange-400/40 hover:bg-orange-400/5 active:scale-[0.98]">
            <span className="block max-w-[16rem] truncate text-sm font-semibold text-slate-100">{m.description}</span>
            <span className="mt-0.5 block text-[11px] text-slate-500">
              {MEAL_LABEL[m.type] || m.type}{m.grams ? ` · ${m.grams} g` : ""} · {formatMealMetric(m, "kcal")} kcal
            </span>
          </button>
        ))}
      </div>
    </div>
  ) : null;

  const mealListBlock = (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <UtensilsCrossed className="h-5 w-5 text-orange-300" />
          Heutiges Log ({meals.length})
          {/* Ballaststoff-Tendenz des Tages — geschätzt, kein Manual-Log-Feld. */}
          <FiberTendencyPill meals={meals} />
        </h3>
        {viewSwitcher}
      </div>
      {mealListInner}
    </div>
  );

  const pendingAiAnalyzing = pendingAiEntries.some((entry) => entry.id === analyzingAiEntryId);
  const pendingAiBlock = AI_ENABLED && cloud && pendingAiEntries.length > 0 && (
    <div className="rounded-3xl border border-amber-400/20 bg-amber-400/5 p-5 backdrop-blur">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-amber-300">
        {pendingAiAnalyzing ? (
          <>
            <Spinner className="text-base leading-none" />
            Gespeichert — KI analysiert ({pendingAiEntries.length})
          </>
        ) : (
          <>
            <AlertTriangle className="h-4 w-4" />
            Analyse ausstehend ({pendingAiEntries.length})
          </>
        )}
      </h3>
      <div className="space-y-2">
        {pendingAiEntries.map((entry) => (
          <div key={entry.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-slate-900/40 px-4 py-3">
            <div className="min-w-0 flex-1 truncate text-sm text-slate-200">{entry.text}</div>
            {entry.id === analyzingAiEntryId ? (
              <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Spinner className="text-sm leading-none" />
                wird analysiert
              </span>
            ) : (
              <button
                onClick={() => reanalyzePending.mutate(entry)}
                disabled={reanalyzePending.isPending && reanalyzePending.variables?.id === entry.id}
                title="Neu analysieren"
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors">
                <RefreshCw className={twMerge("h-3.5 w-3.5", reanalyzePending.isPending && reanalyzePending.variables?.id === entry.id && "animate-spin")} />
                Neu analysieren
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const journalBlock = (
    <>
      <form onSubmit={handleNotesSave} className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur shadow-glow">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-wide">Notizen</h2>
            <p className="text-xs text-slate-500">Tagesnotiz für dieses Datum. Dieselbe Notiz zeigt das Dashboard und liest das Journal.</p>
          </div>
        </div>
        {editor.status === "error" && (
          <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            <span>{editor.error}</span>
            <button type="button" onClick={handleNotesSave} className="rounded-full bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-100">Erneut versuchen</button>
          </div>
        )}
        {editor.dirty && notesReady && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-100">
            <span>Ungespeicherte Änderungen für diesen Tag.</span>
            <button type="button" onClick={() => dispatchNotes({ type: "discard" })} className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200">Verwerfen</button>
          </div>
        )}
        {Object.keys(editor.drafts || {}).some((key) => key !== date && !key.startsWith("pending:")) && (
          <p className="mb-3 text-xs text-slate-400">Für einen anderen Tag liegt noch eine ungespeicherte Notiz auf diesem Gerät. Sie erscheint wieder, wenn du diesen Tag öffnest.</p>
        )}
        <textarea
          ref={notesRef}
          id="journal-notes"
          className={twMerge(
            "w-full rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-400/50 outline-none transition-all",
            log_view_mode === "minimal" ? "min-h-[240px]" : "min-h-[160px]"
          )}
          value={notesReady || editor.dirty ? text : ""}
          onChange={(e) => dispatchNotes({ type: "edit", text: e.target.value })}
          disabled={!notesReady || editor.status === "saving"}
          placeholder={notesReady ? "Was hat dich heute bewegt? Training, Schlaf, Befinden..." : "Notiz wird geladen …"}
        />

        <button disabled={!canSaveNote(editor) || (!editor.dirty && editor.status !== "error") || editor.status === "saving"} className="mt-4 w-full rounded-full bg-sky-300 py-4 font-bold text-slate-950 disabled:opacity-60 hover:bg-sky-200 transition-colors shadow-lg active:scale-[0.98]">
          {editor.status === "saving" || loading ? "Speichere..." : "Notizen speichern"}
        </button>

        {AI_ENABLED && cloud && (
          <button
            type="button"
            onClick={handleJournalCheck}
            disabled={journalCheckLoading || !notesReady || !text.trim()}
            className="mt-2 w-full flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 py-3 text-sm font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-50 transition-colors"
          >
            <ScanSearch className="h-4 w-4" />
            {journalCheckLoading ? "Gleiche ab..." : "Mit Log abgleichen"}
          </button>
        )}
      </form>

      {journalCheckError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          {journalCheckError}
        </div>
      )}

      {journalSuggestions.length > 0 && (
        <div className="rounded-3xl border border-sky-400/20 bg-sky-400/5 p-5 backdrop-blur">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-sky-300">
            <ScanSearch className="h-4 w-4" />
            Im Journal erwähnt, aber nicht geloggt
          </h3>
          <div className="space-y-2">
            {journalSuggestions.map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-slate-900/40 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-slate-100">{item.name}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    <span className="text-orange-300">{item.kcal || 0} kcal</span>
                    {" · "}P {item.protein || 0}g · C {item.carbs || 0}g · F {item.fat || 0}g
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => acceptJournalSuggestion.mutate(item)}
                    disabled={acceptJournalSuggestion.isPending}
                    title="Übernehmen"
                    aria-label={`Vorschlag übernehmen: ${item.name}`}
                    className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-2 text-emerald-300 hover:bg-emerald-400/20 transition relative after:absolute after:-inset-2.5 after:content-['']">
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setJournalSuggestions((prev) => prev.filter((s) => s !== item))}
                    title="Verwerfen"
                    aria-label={`Vorschlag verwerfen: ${item.name}`}
                    className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition relative after:absolute after:-inset-2.5 after:content-['']">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  // Dashboard-Modus: Tagesbilanz-Kacheln entfernt — der App-Header (main.jsx)
  // zeigt die Tagessumme bereits; doppelt war redundant.
  if (log_view_mode === "dashboard") {
    return (
      <div className="space-y-6">
        {undoToast}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UtensilsCrossed className="h-6 w-6 text-orange-300" />
            <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
          </div>
        </div>
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="space-y-6">
            <details className="group rounded-3xl border border-white/10 bg-white/5 backdrop-blur open:pb-2">
              <summary className="cursor-pointer list-none p-5 text-sm font-semibold uppercase tracking-widest text-slate-400 group-open:text-orange-300">
                + Mahlzeit loggen
              </summary>
              <div className="space-y-6 px-5 pb-5">{loggingBlock}</div>
            </details>
            {mealListBlock}
            {reuseBlock}
            {pendingAiBlock}
          </section>
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <NotebookPen className="h-6 w-6 text-sky-300" />
              <h2 className="text-2xl font-bold tracking-tight">Tagebuch</h2>
            </div>
            {journalBlock}
          </section>
        </div>
      </div>
    );
  }

  if (log_view_mode === "timeline") {
    return (
      <div className="space-y-6">
        {undoToast}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UtensilsCrossed className="h-6 w-6 text-orange-300" />
            <h2 className="text-2xl font-bold tracking-tight">Timeline</h2>
          </div>
        </div>
        <details className="group rounded-3xl border border-white/10 bg-white/5 backdrop-blur">
          <summary className="cursor-pointer list-none p-5 text-sm font-semibold uppercase tracking-widest text-slate-400 group-open:text-orange-300">
            + Mahlzeit loggen
          </summary>
          <div className="space-y-6 px-5 pb-5">{loggingBlock}</div>
        </details>
        {mealListBlock}
        {reuseBlock}
        {pendingAiBlock}
        <div className="grid gap-6 lg:grid-cols-2">
          {journalBlock}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {undoToast}
      {/* Left Column: Food Logging */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <UtensilsCrossed className="h-6 w-6 text-orange-300" />
          <h2 className="text-2xl font-bold tracking-tight">Ernährung</h2>
        </div>
        {loggingBlock}
        {mealListBlock}
        {reuseBlock}
        {pendingAiBlock}
      </section>

      {/* Right Column: Notizen */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <NotebookPen className="h-6 w-6 text-sky-300" />
          <h2 className="text-2xl font-bold tracking-tight">Tagebuch</h2>
        </div>
        {journalBlock}
      </section>
    </div>
  );
}
