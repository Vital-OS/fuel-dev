import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cookAgainInput, COOK_AGAIN, applyPotEdit } from '../src/client/lib/potsLogic.js';

const reis = {
  id: 'p1', name: 'Reis mit Eiern', ingredients: '500 g Reis, 5 Eier',
  cooked_on: '2026-12-16', macros: { kcal: 1000, protein: 60, carbs: 150, fat: 20 },
  micros: { iron: 10 }, days: { '2026-12-16': { fraction: 0.5, meal_id: 'm1' } },
};

test('100 % übernimmt Makros und Zutaten unverändert, Kochtag = heute', () => {
  const r = cookAgainInput(reis, 100, '2026-12-18');
  assert.equal(r.name, 'Reis mit Eiern');
  assert.equal(r.ingredients, '500 g Reis, 5 Eier');
  assert.equal(r.cooked_on, '2026-12-18');
  assert.deepEqual(r.macros, { kcal: 1000, protein: 60, carbs: 150, fat: 20 });
  assert.equal(r.extras.micros.iron, 10);
  assert.equal(r.days, undefined, 'Tagesanteile werden nicht kopiert');
});

test('50 % halbiert Makros und Mikros, vermerkt die Menge', () => {
  const r = cookAgainInput(reis, 50, '2026-12-18');
  assert.deepEqual(r.macros, { kcal: 500, protein: 30, carbs: 75, fat: 10 });
  assert.equal(r.extras.micros.iron, 5);
  assert.match(r.ingredients, /Menge: 50 % des ursprünglichen Topfs/);
});

test('Grenzen des Reglers sind 25–200 %', () => {
  assert.equal(COOK_AGAIN.min, 25);
  assert.equal(COOK_AGAIN.max, 200);
  assert.equal(cookAgainInput(reis, 200, '2026-12-18').macros.kcal, 2000);
  assert.throws(() => cookAgainInput(reis, 0, '2026-12-18'));
});

test('applyPotEdit übernimmt geänderten Kochtag', () => {
  const pot = { id: 'p', name: 'Reis', ingredients: '', cooked_on: '2026-12-20', macros: { kcal: 1000, protein: 40, carbs: 200, fat: 15 }, days: {} };
  const next = applyPotEdit(pot, { name: 'Reis', ingredients: '', macros: pot.macros, cooked_on: '2026-12-19' });
  assert.equal(next.cooked_on, '2026-12-19');
  assert.equal(applyPotEdit(pot, { name: 'Reis', ingredients: '', macros: pot.macros }).cooked_on, '2026-12-20');
});

test('potFromRows: Referenz-Topf aus Zutaten (Makros + Mikros, unbekannt bleibt unbekannt)', async () => {
  const { potFromRows, ingredientProfile, rowFromIngredient } = await import('../src/client/lib/potsLogic.js');
  const reis = rowFromIngredient({ id: 'reis', name: 'Reis', macros: { kcal: 351, protein: 7.4, carbs: 76, fat: 1.7, fiber: 1.4 }, micros: { magnesium_mg: 25, iron_mg: 0.7 } }, '500');
  const ei = rowFromIngredient({ id: 'ei', name: 'Ei', macros: { kcal: 137, protein: 12.6, carbs: 0.7, fat: 9.9, fiber: 0 }, micros: { iron_mg: 1.8, vitamin_b12_ug: 1.9 } }, '250');
  const pot = potFromRows([reis, ei], new Date('2026-12-20T12:00:00Z'));
  assert.equal(pot.macros.kcal, Math.round(351 * 5 + 137 * 2.5));
  assert.equal(pot.macros.protein, 68.5);
  assert.ok(Math.abs(pot.extras.micros.iron_mg - (0.7 * 5 + 1.8 * 2.5)) < 1e-6);
  assert.equal(pot.extras.micros.magnesium_mg, 125);
  assert.ok(Math.abs(pot.extras.micros.vitamin_b12_ug - 4.75) < 1e-6);
  assert.equal(pot.extras.micros.fiber_g, 7);
  assert.equal(pot.extras.components[0].per_100g.iron_mg, 0.7);
  assert.equal(potFromRows([{ ...reis, amount: '' }]), null);
  assert.equal(ingredientProfile({ macros: { kcal: 1 } }).kcal, 1);
});
