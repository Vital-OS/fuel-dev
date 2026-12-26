import { Leaf } from "lucide-react";
import { MealRow, CardEmpty, CardHeader } from "../../components/ui.jsx";

export default function TodayMeals({ meals, setActiveTab }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5 flex flex-col transition hover:border-white/20">
      <CardHeader icon={Leaf} title="Today" accent="text-emerald-300">
        <button
          onClick={() => setActiveTab("log")}
          className="rounded-full bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
        >
          + Quick Log
        </button>
      </CardHeader>
      <div className="space-y-3 flex-1">
        {meals?.length ? (
          meals.map((meal) => <MealRow key={meal.id} meal={meal} />)
        ) : (
          <CardEmpty text="Keine Mahlzeiten geloggt — starte oben mit dem Quick Log." />
        )}
      </div>
    </section>
  );
}
