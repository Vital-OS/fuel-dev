import { twMerge } from "tailwind-merge";
import { dayFiber, fiberTendency, FIBER_TENDENCIES } from "../lib/fiberTendency.js";

// Ballaststoff-Tendenz des Tages (↑ viele / — einige / ↓ kaum), geschätzt aus
// den geloggten Mahlzeiten. Bewusst ohne Gramm-Zahl und ohne Eingabefeld —
// Ballaststoffe werden nie manuell getrackt, sondern aus der Nahrung geschätzt
// (Owner-Entscheid 2026-12-09). Ohne Mahlzeiten gibt es keine Aussage, die
// Pill rendert dann nichts.
export default function FiberTendencyPill({ meals, className }) {
  if (!Array.isArray(meals) || meals.length === 0) return null;
  const tendency = fiberTendency(dayFiber(meals));
  if (!tendency) return null;
  const meta = FIBER_TENDENCIES[tendency];
  return (
    <span
      title={meta.aria}
      aria-label={meta.aria}
      className={twMerge(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold",
        className
      )}
    >
      <span className="text-slate-300">Ballaststoffe</span>
      <span aria-hidden="true" className={meta.textClass}>{meta.glyph}</span>
    </span>
  );
}
