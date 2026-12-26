import test from "node:test";
import assert from "node:assert/strict";
import { reuseMealAsDraft } from "../src/client/lib/mealReuse.js";

test("reuse creates a draft with fresh identity and keeps the original untouched", () => {
  const original = {
    id: "m1",
    type: "breakfast",
    description: "Haferflocken mit Milch",
    notes: "50 g Haferflocken",
    kcal: 290, protein: 10, carbs: 38, fat: 6,
    grams: 250,
    components: [
      { name: "Haferflocken", amount_g: 50, kcal: 190, protein: 6.5, carbs: 33, fat: 3 },
      { name: "Milch", amount_g: 200, kcal: 100, protein: 3.5, carbs: 5, fat: 3 },
    ],
    logged_at: "2026-12-09T08:00:00.000Z",
  };
  const { form, baseline } = reuseMealAsDraft(original, { time: "07:30" });
  assert.equal(form.id, null); // eigene ID erst beim Speichern
  assert.equal(form.time, "07:30");
  assert.equal(form.description, "Haferflocken mit Milch");
  assert.equal(form.type, "breakfast");
  assert.equal(form.grams, 250);
  assert.equal(form.kcal, 290);
  assert.deepEqual(form.components, original.components);
  assert.equal(baseline.grams, 250); // Portion Scaling greift am Entwurf
  assert.equal(original.id, "m1");
  assert.equal(original.logged_at, "2026-12-09T08:00:00.000Z");
});

test("reuse without portion has no scaling baseline, missing macros stay empty strings", () => {
  const { form, baseline } = reuseMealAsDraft({ id: "x", type: "snack", description: "Apfel", kcal: null, protein: null, carbs: null, fat: null }, { time: "10:00" });
  assert.equal(baseline, null);
  assert.equal(form.kcal, "");
  assert.equal(form.grams, "");
  assert.equal(form.time, "10:00");
});

test("reuse rejects missing meal", () => {
  assert.throws(() => reuseMealAsDraft(null), /Keine Mahlzeit/);
  assert.throws(() => reuseMealAsDraft(undefined), /Keine Mahlzeit/);
});
