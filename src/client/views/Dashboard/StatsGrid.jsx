import { useState } from "react";
import { Activity, UtensilsCrossed, Waves, Wheat } from "lucide-react";
import { Card } from "../../components/ui.jsx";
import { formatMetric } from "../../../shared/utils/utils.js";
import { dayFiber, fiberTendency, FIBER_TENDENCIES } from "../../lib/fiberTendency.js";
import { useSettings } from "../../store.js";
import { viennaNow, waterNudge, proteinNudge, pickActiveNudge, loadCooldowns } from "../../lib/nudges.js";

// State-Farbe wie im Mikro-Grid: grün ab 90 %, orange ab 50 %, sonst rot.
const stateBarColor = (pct) => (pct >= 90 ? "bg-emerald-400" : pct >= 50 ? "bg-amber-500" : "bg-red-500");

function MiniBar({ pct, color }) {
  return (
    <div className="mt-3 h-1.5 w-full max-w-[10rem] rounded-full bg-white/10" aria-hidden="true">
      <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

// Streak-Badge (Issue #93): 🔥 N oben in der Card, Tap klappt die 14-Tage-
// Mini-Heatmap auf. Bestwert hängt am Titel, damit ein Reset nicht bei 0 landet.
function StreakBadge({ streak }) {
  const [open, setOpen] = useState(false);
  if (!streak || streak.current <= 0) return null;
  return (
    <span className="relative">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-300"
        title={`Streak: ${streak.current} Tage in Folge · Best: ${streak.best} — tippen für den Verlauf der letzten 14 Tage`}
      >
        🔥 {streak.current}
      </button>
      {open && (
        <span className="absolute right-0 top-7 z-10 grid w-max grid-cols-7 gap-1 rounded-xl border border-white/10 bg-slate-900 p-2 shadow-xl">
          {streak.history.map((h) => (
            <span
              key={h.date}
              title={`${h.date}: ${h.met ? "Ziel erreicht ✓" : "nicht erreicht"}`}
              className={`h-3 w-3 rounded-sm ${h.met ? "bg-emerald-400" : "bg-white/10"}`}
            />
          ))}
        </span>
      )}
    </span>
  );
}

export default function StatsGrid({ mealsCount, totalProtein, waterMl, meals = [], streaks, onWaterCardTap, isToday = true }) {
  // Tendenz-Pfeil statt Gramm-Zahl (Owner-Entscheid): Ballaststoffe stehen
  // neben dem Wasser-Tageswert, werden aus der Nahrung geschätzt und nie
  // manuell geloggt.
  const fiberMeta = FIBER_TENDENCIES[fiberTendency(dayFiber(meals))];
  const { meals_goal, protein_goal, water_goal, nudges_enabled } = useSettings();

  const mealsPct = meals_goal > 0 ? (mealsCount / meals_goal) * 100 : 0;
  const proteinPct = protein_goal > 0 ? (totalProtein / protein_goal) * 100 : 0;
  const waterPct = water_goal > 0 ? (waterMl / water_goal) * 100 : 0;

  const proteinRest = Math.max(0, Math.round(protein_goal - totalProtein));
  const waterTendenz = waterPct >= 100 ? "hydriert ✓" : waterPct >= 50 ? "auf Kurs" : "hinter dem Plan";

  // Zeitbewusste Nudges (Issue #95): max. 1 aktiver Nudge, Priorität Wasser >
  // Protein, 2 h Cooldown nach Interaktion, nur heute und nur wenn aktiviert.
  const now = viennaNow();
  const cooldowns = loadCooldowns();
  let activeNudge = null;
  if (nudges_enabled && isToday) {
    activeNudge = pickActiveNudge({
      water: waterNudge({ waterMl, waterGoal: water_goal, hour: now.hour, cooldownUntil: cooldowns.water || 0 }),
      protein: proteinNudge({ protein: totalProtein, proteinGoal: protein_goal, hour: now.hour, cooldownUntil: cooldowns.protein || 0 }),
    });
  }
  const waterHint = activeNudge?.metric === "water"
    ? `${activeNudge.text} · Ziel: ${formatMetric(water_goal)} ml`
    : `Tendenz: ${waterTendenz} · Ziel: ${formatMetric(water_goal)} ml`;
  const proteinHint = proteinRest <= 0
    ? "Tagesziel erreicht ✓"
    : activeNudge?.metric === "protein"
      ? activeNudge.text
      : `Noch ${formatMetric(proteinRest)} g bis zum Tagesziel`;

  // Mini-Timeline: ein Dot pro Mahlzeit, gefüllt bis meals_goal.
  const dotCount = Math.max(meals_goal, mealsCount);
  const dots = Array.from({ length: dotCount }, (_, i) => i < mealsCount);

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Card
        icon={UtensilsCrossed}
        title="Meals"
        value={mealsCount}
        hint={mealsCount === 0 ? "Noch nichts geloggt – starte mit dem Frühstück" : `${mealsCount} / ${meals_goal} Mahlzeiten`}
        badge={<StreakBadge streak={streaks?.meals} />}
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
        hint={proteinHint}
        accent="text-emerald-300"
        badge={<StreakBadge streak={streaks?.protein} />}
      >
        <MiniBar pct={proteinPct} color={stateBarColor(proteinPct)} />
      </Card>
      <Card
        icon={Waves}
        title="Water"
        value={`${waterMl} ml`}
        hint={waterHint}
        accent="text-sky-300"
        className="border-sky-400/20"
        style={{ background: `rgba(56, 189, 248, ${(0.04 + 0.14 * Math.min(1, waterPct / 100)).toFixed(3)})` }}
        badge={<StreakBadge streak={streaks?.water} />}
        onClick={isToday ? onWaterCardTap : undefined}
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
