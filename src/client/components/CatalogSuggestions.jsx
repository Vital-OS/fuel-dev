import { track } from "../lib/analytics/posthog.js";
import { EVENTS } from "../lib/analytics/events.js";
import { catalogSuggestions } from "../lib/mealCatalogMatch.js";

export default function CatalogSuggestions({ items, text, onPick, disabled }) {
  if (disabled) return null;
  const hits = catalogSuggestions(items, text);
  if (!hits.length) return null;
  return (
    <div className="mt-2 rounded-2xl border border-white/10 bg-slate-950/60 p-2">
      <p className="px-2 py-1 text-xs font-medium text-orange-300">Aus deinem Katalog</p>
      {hits.map(({ item, value }) => (
        <button key={value} type="button" onClick={() => { track(EVENTS.fuel_catalog_pick); onPick(value); }}
          aria-pressed={text === value}
          className="flex w-full items-center justify-between gap-2 rounded-xl p-2 text-left text-sm hover:bg-white/10 aria-pressed:bg-orange-400/10">
          <span className="break-words">{item.name || item.description}</span>
          <span className="shrink-0 text-xs text-slate-300">
            {Number(item.yield_g || item.grams) > 0 && `${item.yield_g || item.grams} g · `}
            {Math.round(item.kcal)} kcal
          </span>
        </button>
      ))}
    </div>
  );
}
