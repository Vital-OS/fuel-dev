import { useState } from "react";
import { Trash2, Plus, Check, Pencil, RotateCcw } from "lucide-react";
import { twMerge } from "tailwind-merge";
import {
  PRESETS, eatenFraction, remainingFraction, isFinished, maxFractionFor, daySlots,
  scaledMacros, formatPct, COOK_AGAIN, cookAgainInput,
} from "../../lib/potsLogic.js";
import { todayISO } from "../../lib/db/firestore/utils.js";
import PotForm from "./PotForm.jsx";

function dayLabel(date, today) {
  const diff = Math.round((new Date(`${today}T12:00:00`) - new Date(`${date}T12:00:00`)) / 86400000);
  const short = new Date(`${date}T12:00:00`).toLocaleDateString("de-AT", { weekday: "short", day: "2-digit", month: "2-digit" });
  if (diff === 0) return `Heute · ${short}`;
  if (diff === 1) return `Gestern · ${short}`;
  return short;
}

const macroLine = (m) => `${m.kcal} kcal · P${m.protein} · C${m.carbs} · F${m.fat}`;

// Ein Tag auf der Timeline: gegessener Anteil + Schnellwahl (¼ … ¾, Rest) + freie Prozent-Eingabe.
function DayNode({ pot, date, today, onSet, isCooked }) {
  const entry = pot.days?.[date];
  const fraction = entry?.fraction || 0;
  const max = maxFractionFor(pot, date);
  const rest = remainingFraction(pot);

  const commit = (value) => {
    const pct = Number(String(value).replace(",", "."));
    if (!Number.isFinite(pct)) return;
    onSet(date, pct / 100);
  };

  return (
    <div className="relative pb-5 last:pb-0">
      <span className={twMerge(
        "absolute -left-[19px] top-[3px] h-2.5 w-2.5 rounded-full border-2 bg-slate-950",
        fraction > 0 ? "border-orange-400 bg-orange-400" : "border-white/25",
      )} />
      <div className="mb-1 flex items-center gap-2 font-mono text-[10.5px] text-slate-500">
        <span>{dayLabel(date, today)}</span>
        {isCooked && <span className="rounded-full bg-orange-400/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-orange-300">gekocht</span>}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className={twMerge("text-sm font-medium", fraction > 0 ? "text-slate-100" : "text-slate-500")}>
            {fraction > 0 ? `${formatPct(fraction)} gegessen` : "noch nichts gegessen"}
          </span>
          {fraction > 0 && <span className="text-[11px] tabular-nums text-slate-500">{macroLine(scaledMacros(pot.macros, fraction))}</span>}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
          <div className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-300 transition-all" style={{ width: `${Math.min(100, fraction * 100)}%` }} />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => {
            const disabled = p.value > max + 0.005;
            const active = Math.abs(fraction - p.value) < 0.005;
            return (
              <button key={p.label} type="button" disabled={disabled} onClick={() => onSet(date, active ? 0 : p.value)}
                className={twMerge(
                  "min-h-9 min-w-[2.5rem] rounded-lg border px-2.5 py-1.5 text-sm font-semibold tabular-nums transition",
                  active ? "border-orange-400/60 bg-orange-400/20 text-orange-200" : "border-white/10 text-slate-300 hover:bg-white/10",
                  disabled && "cursor-not-allowed opacity-30 hover:bg-transparent",
                )}>
                {p.label}
              </button>
            );
          })}
          <button type="button" disabled={rest <= 0} onClick={() => onSet(date, max)}
            title="Den ganzen Rest des Topfs essen"
            className={twMerge(
              "min-h-9 rounded-lg border border-white/10 px-2.5 py-1.5 text-sm font-semibold text-slate-300 transition hover:bg-white/10",
              rest <= 0 && "cursor-not-allowed opacity-30 hover:bg-transparent",
            )}>
            Rest essen · {formatPct(rest)}
          </button>
          <label className="ml-auto flex items-center gap-1 text-xs text-slate-500">
            <input type="number" inputMode="numeric" min={0} max={100} step={5} key={`${date}-${fraction}`}
              defaultValue={fraction > 0 ? Math.round(fraction * 100) : ""} placeholder="–"
              onBlur={(e) => e.target.value !== String(Math.round(fraction * 100)) && commit(e.target.value || 0)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="w-14 rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1 text-right text-sm tabular-nums text-slate-100 outline-none focus:border-orange-400/50" />
            %
          </label>
          {fraction > 0 && (
            <button type="button" onClick={() => onSet(date, 0)} title="Eintrag dieses Tages entfernen" aria-label="Eintrag dieses Tages entfernen"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-red-400/10 hover:text-red-400">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PotCard({ pot, onSetDay, onUpdate, onDelete, onCookAgain, cookDate }) {
  const today = todayISO();
  const [editing, setEditing] = useState(false);
  const [cookOpen, setCookOpen] = useState(false);
  const [cookPct, setCookPct] = useState(COOK_AGAIN.default);
  const [cooking, setCooking] = useState(false);
  const [eatNow, setEatNow] = useState(0); // Anteil, der heute gleich gegessen wird (0 = noch nichts)
  const [extraDays, setExtraDays] = useState([]);
  const [addDate, setAddDate] = useState("");
  const eaten = eatenFraction(pot);
  const rest = remainingFraction(pot);
  const finished = isFinished(pot);
  const slots = daySlots(pot, today, extraDays);
  const again = cookAgainInput(pot, cookPct, cookDate || today);

  async function cookNow() {
    setCooking(true);
    try {
      await onCookAgain(again, eatNow);
      setCookOpen(false);
      setCookPct(COOK_AGAIN.default);
      setEatNow(0);
    } catch {
      // Fehlertext kommt aus usePotActions (Banner in PotsView); Regler bleibt offen zum Nachversuchen.
    } finally {
      setCooking(false);
    }
  }

  return (
    <section className={twMerge("rounded-3xl border bg-white/5 p-5 backdrop-blur", finished ? "border-white/5 opacity-80" : "border-white/10")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold text-slate-100">{pot.name}</h3>
          <p className="mt-0.5 text-xs text-slate-500">Ganzer Topf: {macroLine({ kcal: Math.round(pot.macros.kcal), protein: pot.macros.protein, carbs: pot.macros.carbs, fat: pot.macros.fat })}</p>
          {pot.ingredients && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{pot.ingredients}</p>}
        </div>
        <div className="flex shrink-0">
        <button type="button" title="Nochmal kochen" aria-label="Nochmal kochen" onClick={() => setCookOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-orange-400/10 hover:text-orange-300">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button type="button" title="Topf bearbeiten" aria-label="Topf bearbeiten" onClick={() => setEditing((v) => !v)}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-orange-400/10 hover:text-orange-300">
          <Pencil className="h-4 w-4" />
        </button>
        <button type="button" title="Topf löschen" aria-label="Topf löschen"
          onClick={() => window.confirm(`„${pot.name}" löschen? Bereits geloggte Mahlzeiten bleiben im Log erhalten.`) && onDelete(pot.id)}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-red-400/10 hover:text-red-400">
          <Trash2 className="h-4 w-4" />
        </button>
        </div>
      </div>

      {editing && (
        <div className="mt-4">
          <PotForm initial={pot} onCancel={() => setEditing(false)}
            onSubmit={async (input) => { await onUpdate(pot.id, input); setEditing(false); }} />
        </div>
      )}

      {cookOpen && (
        <div className="mt-4 rounded-2xl border border-orange-400/20 bg-orange-400/5 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-semibold text-orange-200">Nochmal kochen · {cookPct} %</span>
            <span className="text-[11px] tabular-nums text-slate-400">{macroLine(again.macros)}</span>
          </div>
          <input type="range" min={COOK_AGAIN.min} max={COOK_AGAIN.max} step={COOK_AGAIN.step} value={cookPct}
            onChange={(e) => setCookPct(Number(e.target.value))} aria-label="Menge in Prozent des ursprünglichen Topfs"
            className="mt-3 w-full accent-orange-400" />
          <div className="mt-1 flex justify-between text-[10.5px] text-slate-500">
            <span>{COOK_AGAIN.min} %</span><span>100 % = wie beim letzten Mal</span><span>{COOK_AGAIN.max} %</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400">Gleich gegessen:</span>
            {[...PRESETS.filter((p) => p.value !== 0.75 && p.value !== 2 / 3), { value: 1, label: "Alles" }].map((p) => (
              <button key={p.label} type="button" onClick={() => setEatNow(eatNow === p.value ? 0 : p.value)}
                className={twMerge(
                  "min-h-9 min-w-[2.5rem] rounded-lg border px-2.5 py-1.5 text-sm font-semibold tabular-nums transition",
                  eatNow === p.value ? "border-orange-400/60 bg-orange-400/20 text-orange-200" : "border-white/10 text-slate-300 hover:bg-white/10",
                )}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button type="button" onClick={() => { setCookOpen(false); setCookPct(COOK_AGAIN.default); setEatNow(0); }} disabled={cooking}
              className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 disabled:opacity-50">
              Abbrechen
            </button>
            <button type="button" onClick={cookNow} disabled={cooking}
              className="rounded-xl bg-orange-400 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-orange-300 disabled:opacity-50">
              {cooking ? "Lege an…" : (cookDate && cookDate !== today ? `Am ${cookDate.split("-").reverse().slice(0, 2).join(".")}. als neuer Topf` : "Heute als neuer Topf")}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between text-xs">
          <span className="font-semibold text-orange-300">{formatPct(eaten)} gegessen</span>
          <span className={finished ? "flex items-center gap-1 font-semibold text-emerald-300" : "text-slate-400"}>
            {finished ? <><Check className="h-3.5 w-3.5" /> aufgegessen</> : `Rest ${formatPct(rest)} · ${macroLine(scaledMacros(pot.macros, rest))}`}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-white/5">
          <div className={twMerge("h-full rounded-full transition-all", finished ? "bg-emerald-400/70" : "bg-gradient-to-r from-orange-400 to-amber-300")} style={{ width: `${Math.min(100, eaten * 100)}%` }} />
        </div>
      </div>

      <div className="relative mt-5 pl-8">
        <div className="absolute bottom-1 left-[13px] top-1 w-px bg-gradient-to-b from-orange-400/50 to-white/5" aria-hidden />
        {slots.map((date) => (
          <DayNode key={date} pot={pot} date={date} today={today} isCooked={date === pot.cooked_on}
            onSet={(d, f) => onSetDay(pot.id, d, f)} />
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2 pl-8">
        <input type="date" value={addDate} max={today} min={pot.cooked_on} onChange={(e) => setAddDate(e.target.value)}
          className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1 text-xs text-slate-300 outline-none focus:border-orange-400/50" />
        <button type="button" disabled={!addDate || slots.includes(addDate)}
          onClick={() => { setExtraDays((d) => [...d, addDate]); setAddDate(""); }}
          className="flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-300 transition hover:bg-white/10 disabled:opacity-30">
          <Plus className="h-3 w-3" /> Tag ergänzen
        </button>
      </div>
    </section>
  );
}
