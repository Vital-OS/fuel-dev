import { missingMealMacros, sumKnownMealMacro } from "../lib/mealMacros.js";
import StatsGrid from "./Dashboard/StatsGrid.jsx";
import DailyGoals from "./Dashboard/DailyGoals.jsx";
import MacroTrendChart from "./Dashboard/MacroTrendChart.jsx";
import TodayMeals from "./Dashboard/TodayMeals.jsx";
import JournalWidget from "./Dashboard/JournalWidget.jsx";
import MealStreakWidget from "./Dashboard/MealStreakWidget.jsx";
import FirstMealTrend from "./Dashboard/FirstMealTrend.jsx";
import TagesfadenFrontdoor from "./Frontdoor/TagesfadenFrontdoor.jsx";
import IncompleteDayHint from "./Dashboard/IncompleteDayHint.jsx";
import FastingWindowBadge from "../components/FastingWindowBadge.jsx";
import WaterTracker, { WATER_TRACKER_ID } from "./Dashboard/WaterTracker.jsx";
import DaySummary from "./Dashboard/DaySummary.jsx";
import { useGoalStreaks } from "../hooks/useGoalStreaks.js";
import { markInteracted } from "../lib/nudges.js";
import { AI_ENABLED } from "../lib/aiAvailability.js";
import { useViennaDate } from "../hooks/useViennaToday.js";

export default function DashboardView({ openCamera, nutrition, sup, journal, macroTrend, setActiveTab, activeDate }) {
  const meals = nutrition?.meals || [];
  const streak = sup?.stats?.[0]?.current_streak || 0;
  const missing = missingMealMacros(meals);
  const totalKcal = sumKnownMealMacro(meals, "kcal");
  const totalProtein = sumKnownMealMacro(meals, "protein");
  const waterMl = nutrition?.water_ml || 0;
  const today = useViennaDate();
  const isToday = activeDate === today;
  const { data: goalStreaks } = useGoalStreaks(activeDate);

  // Card-Shortcut (Issue #92): Tap auf die Water Card scrollt smooth zur
  // Erfassungs-Card und hebt sie kurz hervor.
  const scrollToWaterTracker = () => {
    const el = document.getElementById(WATER_TRACKER_ID);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("ring-2", "ring-sky-400/60");
    window.setTimeout(() => el.classList.remove("ring-2", "ring-sky-400/60"), 1200);
  };

  return (
    <div className="grid gap-4 sm:gap-6 xl:grid-cols-[1.4fr_0.9fr]">
      <div className="grid gap-4 sm:gap-6">
        <DaySummary activeDate={activeDate} isToday={isToday} nutrition={nutrition} />
        {AI_ENABLED && (
          <section className="min-w-0 rounded-3xl border border-white/10 bg-white/5 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Tagesfaden</h2>
              <button onClick={() => setActiveTab("log")} className="text-sm text-orange-300">Zum Log →</button>
            </div>
            <TagesfadenFrontdoor embedded fd={{ date: activeDate, meals }} onCamera={openCamera} onOpenApp={setActiveTab} />
          </section>
        )}
        {missing.kcal === 0 && <IncompleteDayHint totalKcal={totalKcal} isToday={isToday} />}
        <FastingWindowBadge />
        <FirstMealTrend activeDate={activeDate} />
        <StatsGrid
          mealsCount={meals.length}
          totalProtein={totalProtein}
          waterMl={waterMl}
          meals={meals}
          streaks={goalStreaks}
          onWaterCardTap={scrollToWaterTracker}
          isToday={isToday}
          activeDate={activeDate}
        />
        <WaterTracker date={activeDate} waterMl={waterMl} onInteracted={() => markInteracted("water")} />
        <DailyGoals totalKcal={totalKcal} totalProtein={totalProtein} waterMl={waterMl} missing={missing} />
        <MacroTrendChart macroTrend={macroTrend} />
      </div>

      <aside className="grid gap-4 sm:gap-6">
        <MealStreakWidget activeDate={activeDate} />
        {!AI_ENABLED && <TodayMeals meals={meals} setActiveTab={setActiveTab} />}
        <JournalWidget journal={journal} streak={streak} />
      </aside>
    </div>
  );
}
