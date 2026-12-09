import { CopyPlus, Pencil, Trash2 } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { formatMealMetric } from "../../../../shared/utils/utils.js";

const MEAL_LABEL_FALLBACK = (type) => type;

// "Refined Minimal" — ruhige Zeilenliste mit Trennlinien statt Karte-in-Karte,
// Zahlen rechtsbündig. Eine von drei wählbaren Log-Ansichten (siehe LogView).
export default function MealListMinimal({ meals, mealLabel, formId, onRepeat, onEdit, onDelete, repeatPendingId }) {
  return (
    <div>
      {meals.some((meal) => meal.estimated_fields?.length) && <p className="mb-2 text-xs text-slate-400">≈ geschätzt</p>}

      {meals.map((m) => (
        <div key={m.id}
          className={twMerge(
            "flex items-baseline justify-between gap-3 border-b border-white/5 px-1 py-3 transition last:border-b-0",
            formId === m.id && "bg-orange-400/5"
          )}>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-slate-100">{m.description}</div>
            <div className="mt-0.5 text-[11.5px] text-slate-500">
              {mealLabel[m.type] || MEAL_LABEL_FALLBACK(m.type)}
              {" · "}P{formatMealMetric(m, "protein")} C{formatMealMetric(m, "carbs")} F{formatMealMetric(m, "fat")}
            </div>
          </div>
          <div className="flex shrink-0 items-baseline gap-3">
            <span className="text-sm font-semibold tabular-nums text-slate-100">
              {formatMealMetric(m, "kcal")}<span className="ml-0.5 text-[11px] font-normal text-slate-500">kcal</span>
            </span>
            <div className="flex gap-1">
              <button onClick={() => onRepeat(m)}
                disabled={repeatPendingId === m.id}
                title="Nochmal loggen" aria-label="Nochmal loggen"
                className="rounded-lg p-2 text-slate-500 hover:text-emerald-400 hover:bg-emerald-400/10 transition">
                <CopyPlus className="h-4 w-4" />
              </button>
              <button onClick={() => onEdit(m)}
                title="Bearbeiten" aria-label="Bearbeiten"
                className={twMerge(
                  "rounded-lg p-2 transition",
                  formId === m.id ? "text-orange-400" : "text-slate-500 hover:text-orange-400 hover:bg-orange-400/10"
                )}>
                <Pencil className="h-4 w-4" />
              </button>
              <button onClick={() => onDelete(m.id)}
                title="Löschen" aria-label="Löschen"
                className="rounded-lg p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
