import { mealDetails } from "./mealDetails.js";
import { nowHHMM } from "./mealForm.js";

// Meal Reuse (#78): Mahlzeit eines anderen Tages als *Entwurf* für heute.
// Keine ID — beim expliziten Speichern wird eine eigene ID vergeben, das
// Original bleibt unverändert. Uhrzeit defaultet auf "jetzt", Datum ist der
// Zieldag des Aufrufs. Alle Details (Zutaten, Mikros, Katalog-Verweis,
// geschätzte Felder) werden mitgenommen, damit Portion Scaling (#79) greift.
export function reuseMealAsDraft(meal, { time = nowHHMM() } = {}) {
  if (!meal || typeof meal !== "object") throw new Error("Keine Mahlzeit zum Übernehmen.");
  const form = {
    ...mealDetails(meal),
    id: null,
    type: meal.type || "snack",
    description: meal.description || "",
    notes: meal.notes || "",
    kcal: meal.kcal ?? "",
    protein: meal.protein ?? "",
    carbs: meal.carbs ?? "",
    fat: meal.fat ?? "",
    grams: meal.grams ?? "",
    time,
  };
  return { form, baseline: meal.grams ? { ...form } : null };
}
