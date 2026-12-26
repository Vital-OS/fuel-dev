import { useState } from "react";
import { MoonStar, X } from "lucide-react";
import { CardHeader } from "../../components/ui.jsx";
import { formatMetric } from "../../../shared/utils/utils.js";
import { dayFiber, fiberTendency } from "../../lib/fiberTendency.js";
import { sumKnownMealMacro } from "../../lib/mealMacros.js";
import { useWeekLogs } from "../../hooks/weekLogs.js";
import { viennaNow } from "../../lib/nudges.js";

const DISMISS_PREFIX = "fuel-day-summary-dismissed:";
const SHOW_AFTER_HOUR = 20;

const dismissKey = (date) => `${DISMISS_PREFIX}${date}`;

function isDismissed(date, storage) {
  try {
    return storage?.getItem(dismissKey(date)) === "1";
  } catch {
    return false;
  }
}

// Tagesabschluss (Issue #94): einmal pro Tag ab 20 Uhr (Wiener Zeit) eine
// zusammenfassende Card ganz oben — größter Erfolg zuerst, kompakte Bilanz,
// ein freundlicher Ausblick. Wegwischbar, nie moralisierend, kein Ranking.
export default function DaySummary({ activeDate, isToday, nutrition }) {
  const [dismissed, setDismissed] = useState(() =>
    isDismissed(activeDate, typeof localStorage !== "undefined" ? localStorage : null)
  );
  const weekLogs = useWeekLogs(activeDate);

  if (!isToday || dismissed) return null;
  const now = viennaNow();
  if (now.hour < SHOW_AFTER_HOUR) return null;

  const meals = nutrition?.meals || [];
  const waterMl = nutrition?.water_ml || 0;
  const protein = sumKnownMealMacro(meals, "protein");
  const fiberDown = fiberTendency(dayFiber(meals)) === "down";
  const hasEntries = meals.length > 0 || waterMl > 0;

  // Wochenvergleich fürs „bester Tag“-Satz (aus den Week-Logs, Protein pro Tag).
  const weekProtein = Object.values(weekLogs.data || {}).map((log) =>
    (log.meals || []).reduce((s, m) => s + (Number(m?.protein) || 0), 0)
  );
  const bestWeekProtein = weekProtein.length ? Math.max(...weekProtein) : 0;
  const bestProteinToday = protein > 0 && protein >= bestWeekProtein;

  let headline;
  if (!hasEntries) headline = "Heute war noch nichts los — morgen startet der Tag mit dem Frühstück.";
  else if (bestProteinToday) headline = `Dein bester Protein-Tag diese Woche 💪 (${formatMetric(protein)} g)`;
  else if (waterMl > 0 && waterMl >= 2500) headline = "Wasserziel erreicht — hydriert ✓";
  else if (waterMl > 0) headline = "Wasser war heute stark — weiter so.";
  else headline = "Schöner Tag — und morgen legen wir los.";

  const outlook = !hasEntries
    ? "Morgen früh direkt das erste Meal loggen."
    : fiberDown
      ? "Morgen: Ballaststoffe angehen — da war heute wenig drin."
      : "Morgen weiter so — das läuft.";

  const dismiss = () => {
    try {
      localStorage.setItem(dismissKey(activeDate), "1");
    } catch { /* privat mode */ }
    setDismissed(true);
  };

  return (
    <section className="rounded-3xl border border-indigo-400/20 bg-indigo-400/5 p-4 sm:p-5" aria-label="Tagesabschluss">
      <CardHeader icon={MoonStar} title="Tagesabschluss" accent="text-indigo-300">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tagesabschluss schließen"
          className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/5 hover:text-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </CardHeader>
      <p className="text-base font-medium text-slate-100">{headline}</p>
      {hasEntries && (
        <p className="mt-1 text-sm text-slate-400">
          {formatMetric(waterMl)} ml · {formatMetric(protein)} g Protein · {meals.length} {meals.length === 1 ? "Meal" : "Meals"}
        </p>
      )}
      <p className="mt-2 text-sm text-indigo-200/80">{outlook}</p>
    </section>
  );
}
