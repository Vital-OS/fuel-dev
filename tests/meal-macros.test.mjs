import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMealMacros, mealMacrosAreValid } from '../src/client/lib/mealMacros.js';
import { catalogFromLoggedMeal } from '../src/client/lib/loggedMealCatalog.js';

test('manual values retain unknowns, numeric zero and numeric types through catalog creation', () => {
  const input = { kcal: '100', protein: '', carbs: '0', fat: null };
  assert.deepEqual(normalizeMealMacros(input), { kcal: 100, protein: null, carbs: 0, fat: null });
  const [item] = catalogFromLoggedMeal([], { ...input, id: 'meal', description: 'Example', time: '2026-01-01' });
  assert.equal(item.protein, null); assert.equal(item.carbs, 0); assert.equal(item.kcal, 100);
  assert.equal(mealMacrosAreValid({ ...input, protein: '-1' }), false);
  assert.equal(mealMacrosAreValid({ ...input, protein: 'abc' }), false);
});

test('daily macro coverage distinguishes unknown values from known zero', async () => {
  const { missingMealMacros } = await import('../src/client/lib/mealMacros.js');
  assert.deepEqual(missingMealMacros([{ kcal: 0, protein: null, carbs: '', fat: 2 }, { kcal: '200', protein: 3, carbs: 4, fat: undefined }]), { kcal: 0, protein: 1, carbs: 1, fat: 1 });
  assert.deepEqual(missingMealMacros([]), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
});

test('Katalog-Auto-Upsert falten Mengen-/Pluralvarianten zu einem Eintrag', () => {
  const meal = (desc, id, extra = {}) => ({ id, description: desc, kcal: 380, protein: 15, carbs: 30, fat: 18, time: '2026-02-01T10:00:00Z', ...extra });
  const one = catalogFromLoggedMeal([], meal('Käsleberkäsesemmel', 'm1'));
  assert.equal(one.length, 1);
  assert.equal(one[0].id, 'catalog_m1');
  // Dieselbe Speise, andere Menge/Schreibweise: kein zweiter Eintrag, use_count zählt hoch,
  // Makros des bestehenden Eintrags bleiben unangetastet.
  const two = catalogFromLoggedMeal(one, meal('2 Käsleberkäsesemmeln', 'm2'));
  assert.equal(two.length, 1);
  assert.equal(two[0].id, 'catalog_m1');
  assert.equal(two[0].use_count, 2);
  assert.equal(two[0].kcal, 380);
  // Fehlende Mikros werden aus dem neuen Log nachgefüllt, vorhandene nicht überschrieben
  const filled = catalogFromLoggedMeal(two, meal('Käsleberkäsesemmeln', 'm3', { micros: { iron_mg: 1 } }));
  assert.deepEqual(filled[0].micros, { iron_mg: 1 });
  const kept = catalogFromLoggedMeal(filled, meal('Käsleberkäsesemmel', 'm4', { micros: { iron_mg: 9 } }));
  assert.deepEqual(kept[0].micros, { iron_mg: 1 });
});
