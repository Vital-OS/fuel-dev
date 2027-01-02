import { useFrontdoorLog } from "./useFrontdoorLog.js";
import { track } from "../../lib/analytics/posthog.js";
import { EVENTS } from "../../lib/analytics/events.js";

export default function FrequentMeals({ date }) {
  const { suggestions, logMeal, undoLast, lastLogged } = useFrontdoorLog(date);
  const meals = suggestions.filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count || a.recency - b.recency).slice(0, 3);
  if (!meals.length && !lastLogged) return null;
  return (
    <details className="rounded-2xl border border-white/10 bg-slate-950/40 px-4"
      onToggle={e => { if (e.currentTarget.open) track(EVENTS.fuel_shortcut, { action: "expand_top_three" }); }}>
      <summary className="cursor-pointer py-3 text-sm font-medium text-orange-200">Häufige Mahlzeiten · {date.split("-").reverse().join(".")}</summary>
      <div className="grid gap-2 pb-3 sm:grid-cols-3">
        {meals.map(item => (
          <button key={item.key} type="button" disabled={logMeal.isPending || undoLast.isPending}
            className="flex items-center justify-between gap-2 rounded-xl bg-white/5 p-3 text-left text-sm hover:bg-orange-400/10 disabled:opacity-50"
            onClick={() => {
              track(EVENTS.fuel_shortcut, { action: "tap_tile" });
              logMeal.mutate(item);
            }}>
            <span className="min-w-0 break-words">{item.description}</span>
            <span className="shrink-0 text-xs text-orange-300">+ {Math.round(item.kcal)} kcal</span>
          </button>
        ))}
      </div>
      {lastLogged && <p role="status" className="pb-3 text-sm">{lastLogged.description} eingetragen
        <button type="button" disabled={undoLast.isPending || logMeal.isPending} onClick={() => undoLast.mutate()} className="ml-3 text-sky-300">Rückgängig</button>
      </p>}
      {(logMeal.isError || undoLast.isError) && <p role="alert" className="pb-3 text-rose-300">Änderung fehlgeschlagen. Bitte erneut versuchen.</p>}
    </details>
  );
}
