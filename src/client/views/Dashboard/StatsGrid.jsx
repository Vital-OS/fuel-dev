import { Activity, UtensilsCrossed, Waves, Wheat } from "lucide-react";
import { Card } from "../../components/ui.jsx";
import { formatMetric } from "../../../shared/utils/utils.js";
import { dayFiber, fiberTendency, FIBER_TENDENCIES } from "../../lib/fiberTendency.js";

export default function StatsGrid({ mealsCount, totalProtein, waterMl, meals = [] }) {
  // Tendenz-Pfeil statt Gramm-Zahl (Owner-Entscheid): Ballaststoffe stehen
  // neben dem Wasser-Tageswert, werden aus der Nahrung geschätzt und nie
  // manuell geloggt.
  const fiberMeta = FIBER_TENDENCIES[fiberTendency(dayFiber(meals))];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card icon={UtensilsCrossed} title="Meals" value={mealsCount} hint="heutige Einträge" />
      <Card icon={Activity} title="Protein" value={`${formatMetric(totalProtein)} g`} hint="aus allen Meals des Tages" />
      <Card icon={Waves} title="Water" value={`${waterMl} ml`} hint="Tageshydration" />
      <Card
        icon={Wheat}
        title="Ballaststoffe"
        value={fiberMeta ? <span className={fiberMeta.textClass}>{fiberMeta.glyph}</span> : "—"}
        hint={fiberMeta ? `Tendenz: ${fiberMeta.word}` : "aus heutigen Mahlzeiten geschätzt"}
      />
    </div>
  );
}
