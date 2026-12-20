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
