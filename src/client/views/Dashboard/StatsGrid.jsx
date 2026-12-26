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

// Wellen-Füllstand in der Water Card (Issue #91): dezente Welle unten in der
// Card, deren Füllhöhe mit dem Tagesfortschritt steigt.
function WaveFill({ pct }) {
  const h = Math.min(100, Math.max(0, pct));
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 overflow-hidden rounded-b-3xl" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-0 bg-sky-400/15 transition-all duration-500" style={{ height: `${(h / 100) * 48}px` }} />
      <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="absolute w-full" style={{ bottom: `${(h / 100) * 48 - 12}px` }}>
        <path d="M0,12 C15,4 35,20 50,12 C65,4 85,20 100,12 L100,24 L0,24 Z" fill="rgba(56,189,248,0.35)" />
      </svg>
    </div>
  );
}

// „letztes Glas vor X h“ — Zeitstempel landet bei jedem Loggen im localStorage
// (WaterTracker), Schlüssel pro Kalendertag.
const lastWaterKey = (date) => `fuel-last-water:${date}`;
function lastWaterLabel(date) {
  try {
    const raw = localStorage.getItem(lastWaterKey(date));
    if (!raw) return null;
    const diffMin = Math.max(0, Math.round((Date.now() - new Date(raw).getTime()) / 60000));
    if (diffMin < 1) return "gerade eben";
    if (diffMin < 60) return `letztes Glas vor ${diffMin} min`;
    return `letztes Glas vor ${Math.floor(diffMin / 60)} h`;
  } catch {
    return null;
  }
}

export default function StatsGrid({ mealsCount, totalProtein, waterMl, meals = [], streaks, onWaterCardTap, isToday = true, activeDate }) {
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
  // Tendenzzeile nach proteinreichem Meal (Issue #90): letztes Meal mit
  // ≥ 30 g Protein → „Stark 💪“ vor den Rest-Hinweis.
  const lastMeal = [...meals].reverse().find((m) => Number(m?.protein) > 0);
  const stark = Number(lastMeal?.protein) >= 30;
  const proteinHint = proteinRest <= 0
    ? "Tagesziel erreicht ✓"
    : activeNudge?.metric === "protein"
      ? activeNudge.text
      : stark
        ? `Stark 💪 — noch ${formatMetric(proteinRest)} g bis zum Tagesziel`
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
        iconClassName={mealsCount === 0 && isToday ? "icon-wiggle" : ""}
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
        className="relative overflow-hidden border-sky-400/20"
        style={{ background: `rgba(56, 189, 248, ${(0.04 + 0.14 * Math.min(1, waterPct / 100)).toFixed(3)})` }}
        badge={
          <span className="flex items-center gap-1.5">
            {isToday && lastWaterLabel(activeDate) && (
              <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 text-[11px] text-sky-200">
                {lastWaterLabel(activeDate)}
              </span>
            )}
            <StreakBadge streak={streaks?.water} />
          </span>
        }
        onClick={isToday ? onWaterCardTap : undefined}
      >
        <MiniBar pct={waterPct} color="bg-sky-400" />
        {isToday && <WaveFill pct={waterPct} />}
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
