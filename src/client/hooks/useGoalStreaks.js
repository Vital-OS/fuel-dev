import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@api";
import * as firestore from "../lib/db.firestore.js";
import { datesEndingAt } from "../../shared/utils/validation.mjs";
import { isCloudRuntime as isCloud } from "../lib/cloudEnv.js";
import { calendarDay } from "../lib/calendarDay.js";
import { useSettings } from "../store.js";
import { computeStreak, loadFreezes, saveFreezes } from "../lib/streaks.js";

// Ziel-Metrik eines Tages erfüllt?
const metWater = (log, goal) => (Number(log?.water_ml) || 0) >= goal;
const metProtein = (log, goal) =>
  (log?.meals || []).reduce((s, m) => s + (Number(m?.protein) || 0), 0) >= goal;
const metMeals = (log, goal) => (log?.meals || []).length >= goal;

// Streaks für Wasser/Protein/Meals über die letzten `days` Tage (inkl. heute).
// Freeze je Metrik: 1 pro Woche, persistiert in localStorage (lib/streaks.js).
export function useGoalStreaks(anchorDate, days = 30) {
  const { water_goal, protein_goal, meals_goal } = useSettings();
  return useQuery({
    queryKey: ["goal-streaks", anchorDate, days, water_goal, protein_goal, meals_goal],
    queryFn: async () => {
      const dates = datesEndingAt(anchorDate, days);

      let logs;
      if (isCloud()) {
        const byDate = await firestore.getNutritionLogsInRange(dates);
        logs = dates.map((d) => ({ date: d, log: byDate[d] }));
      } else {
        logs = await Promise.all(
          dates.map((d) =>
            fetchJson(`/nutrition/log?date=${d}`)
              .then((r) => ({ date: d, log: r.data }))
              .catch(() => ({ date: d, log: null }))
          )
        );
      }

      const today = calendarDay();
      const freezes = loadFreezes();
      const metrics = {
        water: { goal: water_goal, met: metWater },
        protein: { goal: protein_goal, met: metProtein },
        meals: { goal: meals_goal, met: metMeals },
      };

      const result = {};
      let freezeDirty = false;
      for (const [name, { goal, met }] of Object.entries(metrics)) {
        if (!(goal > 0)) {
          result[name] = { current: 0, best: 0, history: [], freezeUsed: false, freezeWeek: null };
          continue;
        }
        const entries = logs.map(({ date, log }) => ({ date, met: met(log, goal) }));
        const streak = computeStreak(entries, { today, freeze: freezes[name] || null });
        result[name] = streak;
        if (streak.freezeUsed) {
          freezes[name] = { weekKey: streak.freezeWeek, used: true };
          freezeDirty = true;
        }
      }
      if (freezeDirty) saveFreezes(freezes);
      return result;
    },
    staleTime: 5 * 60 * 1000,
  });
}
