import { GoalBar, CardHeader } from "../../components/ui.jsx";
import { useSettings } from "../../store.js";
import { Target } from "lucide-react";

export default function DailyGoals({ totalKcal, totalProtein, waterMl, missing = {} }) {
  const { kcal_goal, protein_goal, water_goal } = useSettings();

  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5 transition hover:border-white/20">
      <CardHeader icon={Target} title="Tagesziele" accent="text-orange-300" />
      <div className="grid gap-3">
        <GoalBar label="Kalorien" value={totalKcal} goal={kcal_goal} unit=" kcal" color="bg-orange-400" incomplete={missing.kcal > 0} />
        <GoalBar label="Protein" value={totalProtein} goal={protein_goal} unit="g" color="bg-emerald-400" incomplete={missing.protein > 0} />
        <GoalBar label="Wasser" value={waterMl} goal={water_goal} unit=" ml" color="bg-sky-400" />
      </div>
    </section>
  );
}
