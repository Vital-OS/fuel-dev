import { useState } from "react";
import { Sparkles, Loader2, Plus, X } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { analyzeMealText } from "../../lib/aiMealLogger.js";
import { scanToMeal } from "../../lib/mealDetails.js";
import { PRESETS, potFromRows, rowFromIngredient, rowsFromComponents, ingredientsText } from "../../lib/potsLogic.js";
import { useIngredients } from "../../hooks/usePots.js";
import { todayISO } from "../../lib/db/firestore/utils.js";
import { AI_ENABLED } from "../../lib/aiAvailability.js";

const FIELD = "w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-orange-400/50";
const FIRST_CHOICES = [{ value: 0, label: "noch nichts" }, ...PRESETS.filter((p) => [0.25, 0.5, 0.75].includes(p.value)), { value: 1, label: "alles" }];

// Anlegen (ohne `initial`) und Bearbeiten (`initial` = bestehender Topf: kein Kochtag, kein Erst-Anteil).
const str = (v) => (v == null ? "" : String(Math.round(v * 10) / 10));

export default function PotForm({ initial = null, defaultDate = null, onSubmit, onCancel }) {
  const editing = !!initial;
  const [name, setName] = useState(initial?.name || "");
  const [ingredients, setIngredients] = useState(initial?.ingredients || "");
  const [cookedOn, setCookedOn] = useState(initial?.cooked_on || defaultDate || todayISO());
  const [macros, setMacros] = useState({ kcal: str(initial?.macros?.kcal), protein: str(initial?.macros?.protein), carbs: str(initial?.macros?.carbs), fat: str(initial?.macros?.fat) });
  const [extras, setExtras] = useState(null); // micros / micros_meta / components aus der KI-Schätzung
  const [first, setFirst] = useState(0);
  const [estimating, setEstimating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { data: catalog = [] } = useIngredients();
  // Zutaten aus dem Katalog (Gramm): daraus entstehen Makros UND Mikros ohne KI. Bestehende Töpfe mit Profil werden vorbefüllt.
  const [rows, setRows] = useState(() => rowsFromComponents(initial?.components));
  const computed = potFromRows(rows);
  const updateRow = (i, patch) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const addRow = (id) => { const item = catalog.find((c) => c.id === id); if (item) setRows((rs) => [...rs, rowFromIngredient(item)]); };

  async function estimate() {
    setError("");
    setEstimating(true);
    try {
      // Der Topf ist die GESAMTMENGE aller Zutaten, keine Einzelportion.
      const parsed = await analyzeMealText(`GESAMTER TOPF (alle Portionen zusammen, NICHT eine Einzelportion; Zutaten wie genannt zubereitet): ${ingredients}`);
      const meal = scanToMeal(parsed);
      setMacros({ kcal: String(Math.round(meal.kcal)), protein: String(Math.round(meal.protein)), carbs: String(Math.round(meal.carbs)), fat: String(Math.round(meal.fat)) });
      setExtras({ micros: meal.micros, micros_meta: meal.micros_meta, components: meal.components });
      if (!name.trim() && meal.description) setName(meal.description);
    } catch (e) {
      setError(e?.message || "Schätzung fehlgeschlagen.");
    } finally {
      setEstimating(false);
    }
  }

  const num = (v) => Number(String(v).replace(",", ".")) || 0;
  const valid = name.trim() && (computed ? computed.macros.kcal > 0 : num(macros.kcal) > 0);

  async function submit(e) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        name, ingredients: computed && !ingredients.trim() ? ingredientsText(rows) : ingredients, cooked_on: cookedOn,
        macros: computed ? computed.macros : { kcal: num(macros.kcal), protein: num(macros.protein), carbs: num(macros.carbs), fat: num(macros.fat) },
        extras: computed ? computed.extras : extras, // Katalog-Berechnung vor KI-Schätzung; sonst null
      }, first);
    } catch (err) {
      setError(err?.message || "Speichern fehlgeschlagen.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-orange-400/20 bg-orange-400/5 p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="mb-1 block text-xs text-slate-400">Name des Gerichts</span>
          <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Jasmins speckige Reiseier" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-400">Gekocht am</span>
          <input type="date" className={FIELD} value={cookedOn} max={todayISO()} onChange={(e) => e.target.value && setCookedOn(e.target.value)} />
        </label>
      </div>

      {(catalog.length > 0 || rows.length > 0) && (
        <div className="space-y-2">
          <span className="block text-xs text-slate-400">Zutaten aus dem Katalog (Gramm, roh gewogen) — Makros und Mikros werden daraus berechnet</span>
          {rows.map((r, i) => (
            <div key={`${r.ingredient_id}-${i}`} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm text-slate-100" title={r.name}>{r.name}</span>
              <input type="number" inputMode="decimal" min={0} step={5} aria-label={`Gramm ${r.name}`} className={twMerge(FIELD, "w-24 shrink-0")}
                value={r.amount} onChange={(e) => updateRow(i, { amount: e.target.value })} placeholder="g" />
              <button type="button" aria-label={`${r.name} entfernen`} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-slate-200"><X className="h-4 w-4" /></button>
            </div>
          ))}
          <select value="" onChange={(e) => { addRow(e.target.value); e.target.value = ""; }} className={FIELD} aria-label="Zutat hinzufügen">
            <option value="">+ Zutat aus Katalog hinzufügen…</option>
            {catalog.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {computed && <p className="text-xs text-emerald-300/80">Berechnet: {computed.macros.kcal} kcal · {Object.keys(computed.extras.micros).length} Mikros · aus {computed.extras.components.length} Zutaten</p>}
        </div>
      )}

      <label className="block">
        <span className="mb-1 block text-xs text-slate-400">Was ist alles drin? (Gesamtmenge des Topfs)</span>
        <textarea rows={3} className={FIELD} value={ingredients} onChange={(e) => setIngredients(e.target.value)}
          placeholder="3 kleine Tassen Jasminreis, 1 Zwiebel, 5 Eier, 20 dag Jausenspeck" />
      </label>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">Nährwerte für den ganzen Topf</span>
          {AI_ENABLED && !computed && <button type="button" onClick={estimate} disabled={estimating || !ingredients.trim()}
            className="flex items-center gap-1.5 rounded-lg border border-orange-400/30 bg-orange-400/10 px-2.5 py-1 text-xs font-semibold text-orange-200 transition hover:bg-orange-400/20 disabled:opacity-40">
            {estimating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Per KI schätzen
          </button>}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["kcal", "kcal"], ["protein", "Protein g"], ["carbs", "Carbs g"], ["fat", "Fett g"]].map(([k, label]) => (
            <label key={k} className="block">
              <span className="mb-1 block text-[11px] text-slate-500">{label}</span>
              <input type="number" inputMode="decimal" min={0} className={FIELD} readOnly={!!computed} value={computed ? computed.macros[k] : macros[k]} onChange={(e) => setMacros({ ...macros, [k]: e.target.value })} />
            </label>
          ))}
        </div>
      </div>

      {!editing && <div>
        <span className="mb-1.5 block text-xs text-slate-400">Davon schon gegessen (am Kochtag)</span>
        <div className="flex flex-wrap gap-1.5">
          {FIRST_CHOICES.map((c) => (
            <button key={c.label} type="button" onClick={() => setFirst(c.value)}
              className={twMerge("rounded-lg border px-2.5 py-1 text-sm font-semibold transition",
                first === c.value ? "border-orange-400/60 bg-orange-400/20 text-orange-200" : "border-white/10 text-slate-300 hover:bg-white/10")}>
              {c.label}
            </button>
          ))}
        </div>
      </div>}
      {editing && <p className="text-xs text-slate-500">Geänderte Werte werden auf alle schon geloggten Tagesanteile übertragen.</p>}

      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-xl px-3 py-2 text-sm text-slate-400 transition hover:text-slate-200">Abbrechen</button>
        <button type="submit" disabled={!valid || saving}
          className="rounded-xl bg-orange-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-orange-300 disabled:opacity-40">
          {saving ? "Speichere…" : editing ? "Speichern" : "Topf anlegen"}
        </button>
      </div>
    </form>
  );
}
