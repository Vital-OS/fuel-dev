import test from "node:test";
import assert from "node:assert/strict";
import { scaleComponentAmount, aggregateComponentMacros, withComponentAmount } from "../src/client/lib/portionScaling.js";

const haferflocken = { name: "Haferflocken", amount_g: 50, kcal: 190, protein: 6.5, carbs: 33, fat: 3 };
const milch = { name: "Milch", amount_g: 200, kcal: 100, protein: 3.5, carbs: 5, fat: 3 };

test("50g → 70g scales that ingredient proportionally, the other ingredient stays unchanged", () => {
  const meal = { grams: 250, kcal: 290, protein: 10, carbs: 38, fat: 6, components: [haferflocken, milch] };
  const next = withComponentAmount(meal, 0, 70);
  assert.equal(next.components[0].amount_g, 70);
  assert.equal(next.components[0].kcal, 266); // 190 * 1.4
  assert.equal(next.components[0].protein, 9.1);
  assert.equal(next.components[0].carbs, 46.2);
  assert.equal(next.components[0].fat, 4.2);
  assert.deepEqual(next.components[1], milch); // unverändert
  assert.equal(next.kcal, 366); // 266 + 100 — Tagesaggregation folgt automatisch
  assert.equal(next.protein, 12.6);
  assert.equal(next.grams, 270); // Summe der Zutaten
  // Original bleibt unverändert (Historie #79)
  assert.equal(meal.components[0].amount_g, 50);
  assert.equal(meal.kcal, 290);
});

test("rounding is stable and does not accumulate drift", () => {
  const c = scaleComponentAmount({ name: "X", amount_g: 50, kcal: 100, protein: 3.333, carbs: 0, fat: 0 }, 70);
  assert.equal(c.kcal, 140);
  assert.equal(c.protein, 4.6662);
  const back = scaleComponentAmount(c, 50);
  assert.equal(back.kcal, 100);
  assert.equal(back.protein, 3.333);
});

test("invalid amounts are rejected", () => {
  assert.throws(() => scaleComponentAmount(haferflocken, 0), /Ungültige Menge/);
  assert.throws(() => scaleComponentAmount(haferflocken, -5), /Ungültige Menge/);
  assert.throws(() => scaleComponentAmount(haferflocken, NaN), /Ungültige Menge/);
  assert.throws(() => scaleComponentAmount(haferflocken, "abc"), /Ungültige Menge/);
  assert.throws(() => scaleComponentAmount(haferflocken, Infinity), /Ungültige Menge/);
  assert.throws(() => withComponentAmount({ components: [haferflocken] }, 5, 70), /Unbekannte Zutat/);
  assert.throws(() => withComponentAmount({}, 0, 70), /Unbekannte Zutat/);
});

test("missing nutrient values stay unknown (null), never zero", () => {
  const c = scaleComponentAmount({ name: "Geheimzutat", amount_g: 50, kcal: null, protein: 5, carbs: undefined, fat: 2 }, 70);
  assert.equal(c.kcal, null);
  assert.equal(c.carbs, null);
  assert.equal(c.protein, 7);
  assert.equal(c.fat, 2.8);
  const agg = aggregateComponentMacros([{ kcal: 100 }, { kcal: null, protein: 4 }]);
  assert.equal(agg.kcal, 100); // bekannte Werte summieren sich
  assert.equal(agg.protein, 4);
  assert.equal(agg.fat, null); // nirgends bekannt → unbekannt, nicht 0
});

test("ingredient without reference amount: amount editable, nutrients stay as-is", () => {
  const c = scaleComponentAmount({ name: "Gewürz", kcal: null, protein: 1 }, 5);
  assert.equal(c.amount_g, 5);
  assert.equal(c.kcal, null);
  assert.equal(c.protein, 1);
});

test("aggregated macros with all-known ingredients equal the meal macros", () => {
  const agg = aggregateComponentMacros([haferflocken, milch]);
  assert.deepEqual(agg, { kcal: 290, protein: 10, carbs: 38, fat: 6 });
});
