import { Activity, UtensilsCrossed, Waves, Wheat } from "lucide-react";
import { Card } from "../../components/ui.jsx";
import { formatMetric } from "../../../shared/utils/utils.js";
import { dayFiber, fiberTendency, FIBER_TENDENCIES } from "../../lib/fiberTendency.js";
import { useSettings } from "../../store.js";

// State-Farbe wie im Mikro-Grid: grün ab 90 %, orange ab 50 %, sonst rot.
const stateBarColor = (pct) => (pct >= 90 ? "bg-emerald-400" : pct >= 50 ? "bg-amber-500" : "bg-red-500");

function MiniBar({ pct, color }) {
  return (
    <div className="mt-3 h-1.5 w-full max-w-[10rem] rounded-full bg-white/10" aria-hidden="true">
      <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

export default function StatsGrid({ mealsCount, totalProtein, waterMl, meals = [] }) {
  // Tendenz-Pfeil statt Gramm-Zahl (Owner-Entscheid): Ballaststoffe stehen
  // neben dem Wasser-Tageswert, werden aus der Nahrung geschätzt und nie
  // manuell geloggt.
  const fiberMeta = FIBER_TENDENCIES[fiberTendency(dayFiber(meals))];
  const { meals_goal, protein_goal, water_goal } = useSettings();

  const mealsPct = meals_goal > 0 ? (mealsCount / meals_goal) * 100 : 0;
  const proteinPct = protein_goal > 0 ? (totalProtein / protein_goal) * 100 : 0;
  const waterPct = water_goal > 0 ? (waterMl / water_goal) * 100 : 0;

  const proteinRest = Math.max(0, Math.round(protein_goal - totalProtein));
  const waterTendenz = waterPct >= 100 ? "hydriert ✓" : waterPct >= 50 ? "auf Kurs" : "hinter dem Plan";

  // Mini-Timeline: ein Dot pro Mahlzeit, gefüllt bis meals_goal.
  const dotCount = Math.max(meals_goal, mealsCount);
  const dots = Array.from({ length: dotCount }, (_, i) => i < mealsCount);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        icon={UtensilsCrossed}
        title="Meals"
        value={mealsCount}
        hint={mealsCount === 0 ? "Noch nichts geloggt – starte mit dem Frühstück" : `${mealsCount} / ${meals_goal} Mahlzeiten`}
      >
        <MiniBar pct={mealsPct} color={stateBarColor(mealsPct)} />
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {dots.map((filled, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${filled ? "bg-orange-300" : "bg-white/15"}`} />
          ))}
        </div>
      </Card>
      <Card
        icon={Activity}
        title="Protein"
        value={`${formatMetric(totalProtein)} g`}
        hint={proteinRest > 0 ? `Noch ${formatMetric(proteinRest)} g bis zum Tagesziel` : "Tagesziel erreicht ✓"}
        accent="text-emerald-300"
      >
        <MiniBar pct={proteinPct} color={stateBarColor(proteinPct)} />
      </Card>
      <Card
        icon={Waves}
        title="Water"
        value={`${waterMl} ml`}
        hint={`Tendenz: ${waterTendenz} · Ziel: ${formatMetric(water_goal)} ml`}
        accent="text-sky-300"
        className="border-sky-400/20"
        style={{ background: `rgba(56, 189, 248, ${(0.04 + 0.14 * Math.min(1, waterPct / 100)).toFixed(3)})` }}
      >
        <MiniBar pct={waterPct} color="bg-sky-400" />
      </Card>
      <Card
        icon={Wheat}
        title="Ballaststoffe"
        value={fiberMeta ? <span className={fiberMeta.textClass}>{fiberMeta.glyph}</span> : "—"}
        hint={fiberMeta ? `Tendenz: ${fiberMeta.word}` : "aus heutigen Mahlzeiten geschätzt"}
        accent="text-amber-200"
      />
    </div>
  );
}
