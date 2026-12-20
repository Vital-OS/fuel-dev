import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cookAgainInput, COOK_AGAIN, recentDishes } from '../src/client/lib/potsLogic.js';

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

test('recentDishes: je Gericht nur der jüngste Topf, begrenzt', () => {
  const pots = [
    { id: 'a', name: 'Reis mit Eiern' }, { id: 'b', name: 'reis mit eiern ' },
    { id: 'c', name: 'Linsen' }, { id: 'd', name: 'Chili' }, { id: 'e', name: 'Suppe' },
  ];
  assert.deepEqual(recentDishes(pots, 3).map((p) => p.id), ['a', 'c', 'd']);
  assert.deepEqual(recentDishes([], 3), []);
});
