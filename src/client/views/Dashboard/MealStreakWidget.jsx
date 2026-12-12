import { Flame } from "lucide-react";
import { useMealStreak } from "../../hooks/useNutrition.js";
import { CardHeader } from "../../components/ui.jsx";

export default function MealStreakWidget({ activeDate }) {
  const { data, isLoading } = useMealStreak(activeDate);

  const current = data?.current ?? 0;
  const best = data?.best ?? 0;
  const loggedDays = data?.loggedDays ?? 0;
  const days = data?.days ?? 30;
  const isRecord = current > 0 && current === best;

  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur transition hover:border-white/20">
      <CardHeader icon={Flame} title="Logging-Streak" accent={current > 0 ? "text-orange-400" : "text-slate-500"}>
        {isRecord && (
          <span className="rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-orange-300">
            Rekord
          </span>
        )}
      </CardHeader>
      {isLoading ? (
        <p className="text-sm text-slate-400">Lade Streak…</p>
      ) : (
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-4xl font-bold text-slate-100">
              {current}
              <span className="ml-1 text-base font-normal text-slate-400">Tage</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {current > 0
                ? "in Folge mit geloggter Mahlzeit"
                : "Streak gebrochen — heute wieder starten"}
            </p>
          </div>
          <div className="text-right text-xs text-slate-400">
            <p>Rekord: <span className="text-slate-200">{best}d</span></p>
            <p>{loggedDays}/{days} Tage geloggt</p>
          </div>
        </div>
      )}
    </section>
  );
}
