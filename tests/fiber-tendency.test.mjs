import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dayFiber, estimateMealFiber, fiberClass, fiberTendency, FIBER_DACH_G,
} from '../src/client/lib/fiberTendency.js';
import { knownMicros } from '../src/client/lib/knownMicros.js';
import { scaleMeal } from '../src/client/lib/mealDetails.js';
import { DACH, MICRO_KEYS, getStatus } from '../src/shared/config/dach.mjs';

// ── Tendenz-Klassifikation: ↓ / — / ↑ aus dem D-A-CH-Richtwert (30 g/Tag) ────
// Konsistent zur getStatus-Logik der übrigen Mikros: <50 % kritisch (↓),
// 50–90 % Warnung (—), ≥90 % ok (↑) — bei 30 g also ↓ <15, — 15–27, ↑ ≥27.
test('fiber tendency thresholds match the DACH getStatus logic', () => {
  assert.equal(FIBER_DACH_G, 30);
  assert.equal(fiberTendency(35), 'up');
  assert.equal(fiberTendency(27), 'up');
  assert.equal(fiberTendency(26.9), 'neutral');
  assert.equal(fiberTendency(15), 'neutral');
  assert.equal(fiberTendency(14.9), 'down');
  assert.equal(fiberTendency(0), 'down');
  assert.equal(fiberTendency(Number.NaN), null);
  assert.equal(fiberTendency(30, 0), null);
  // DACH-%-Berechnung mit fiber wie bei den übrigen Mikros:
  assert.equal(getStatus(27, DACH.fiber_g.value), 'ok');
  assert.equal(getStatus(15, DACH.fiber_g.value), 'warning');
  assert.equal(getStatus(14.9, DACH.fiber_g.value), 'critical');
});

// ── Reissorten-Heuristik: Reis ist nicht gleich Reis ─────────────────────────
// Gleiche Mahlzeit, nur die Sorte im Namen unterscheidet sich — Basmati/Jasmin
// müssen schlechter abschneiden als Parboiled, Naturreis und Wildreis.
test('rice variety in the name decides the fiber estimate', () => {
  const mealWith = (desc) => ({ description: desc, kcal: 533 });
  const basmati = estimateMealFiber(mealWith('Basmati Reis mit Eiern (25 % vom Topf)'));
  const jasmin = estimateMealFiber(mealWith('Jasmin Reis mit Eiern'));
  const parboiled = estimateMealFiber(mealWith('Parboiled Reis mit Eiern'));
  const naturreis = estimateMealFiber(mealWith('Naturreis mit Eiern'));
  const wildreis = estimateMealFiber(mealWith('Wildreis mit Eiern'));

  assert.ok(basmati > 0 && basmati < 3, `Basmati ~1,9 g erwartet, war ${basmati}`);
  assert.equal(basmati, jasmin); // beide „quasi Weißbrot"
  assert.ok(parboiled > basmati, 'Parboiled > Basmati');
  assert.ok(naturreis > parboiled, 'Naturreis > Parboiled');
  assert.ok(wildreis > naturreis, 'Wildreis > Naturreis');
  assert.ok(naturreis > basmati * 2.5, 'Naturreis deutlich über Basmati');
  // Unbenannter Reis fällt konservativ auf die weiße Klasse, nicht auf einen
  // Mischwert aller Sorten:
  assert.equal(estimateMealFiber(mealWith('Reis mit Eiern')), basmati);
});

test('fiber class never folds rice varieties together and avoids false positives', () => {
  assert.match(String(fiberClass('Basmati Reis')?.note), /169756/);
  assert.match(String(fiberClass('Parboiled Reis')?.note), /169758/);
  assert.match(String(fiberClass('Naturreis')?.note), /169703/);
  assert.match(String(fiberClass('Wildreis')?.note), /169726/);
  // Komposita „…beeren" treffen die Obst-Klasse — aber niemals die Reis-
  // Klasse: „reis" matcht nur als ganzes Wort, „Grieß(brei)" bleibt frei:
  const preisel = fiberClass('Preiselbeeren mit Sahne');
  assert.ok(preisel && preisel.kcalPer100 === 60, 'Preiselbeeren = Obst-Klasse');
  assert.equal(fiberClass('Grießbrei mit Zimt'), null, '„reis" in Grieß(brei) darf nicht matchen');
  // Eier/Fleisch/Milch ohne pflanzliche Beimischung: keine Klasse, kein Fiber:
  assert.equal(fiberClass('3 Eier Spiegel'), null);
  // Zusammengesetzte Wörter bleiben matchbar:
  assert.ok(fiberClass('Roggenvollkornbrot mit Butter'), 'Vollkorn-Klasse matcht zusammengesetzt');
});

// ── Wertigkeit der Schätzpfade ───────────────────────────────────────────────
test('known micros fiber_g wins over heuristics and survives knownMicros', () => {
  assert.ok(MICRO_KEYS.includes('fiber_g'), 'fiber_g muss im MICRO_KEYS-Schema sein');
  const kept = knownMicros({ fiber_g: 4.2, calcium_mg: 10, unsinn: 5 });
  assert.equal(kept.fiber_g, 4.2);
  assert.equal(kept.unsinn, undefined);
  // Pfad 1 hat Vorrang — auch 0 ist ein bekannter Wert:
  assert.equal(estimateMealFiber({ description: 'Linseneintopf', kcal: 500, micros: { fiber_g: 0 } }), 0);
  assert.equal(estimateMealFiber({ description: 'Linseneintopf', kcal: 500, micros: { fiber_g: 12.4 } }), 12.4);
});

test('catalog hint (manufacturer per 100 g) beats the generic class', () => {
  const meal = { kcal: 348, catalog_item_id: 'ingredient_clever_basmati_reis_roh', description: 'CLEVER Basmati Reis roh' };
  assert.equal(estimateMealFiber(meal), 1.0); // Hersteller: 1,0 g/100 g statt USDA 1,3
  const parb = { kcal: 351, catalog_id: 'ingredient_clever_parboiled_reis_roh' };
  assert.equal(estimateMealFiber(parb), 1.4);
});

test('components are estimated per item — rice counts, eggs do not', () => {
  // Realer Datensatz 2026-12-07 (Basmati 75 g roh = 260 kcal, Eier = 155 kcal):
  const meal = {
    description: 'Basmati Reis mit Eier', kcal: 415,
    components: [
      { name: 'Basmati Reis', qty_text: '75g roh', amount_g: 75, kcal: 260, protein: 5.5, carbs: 57, fat: 0.5 },
      { name: 'Eier', qty_text: '2 Stück', amount_g: null, kcal: 155, protein: 12.6, carbs: 1.2, fat: 10.5 },
    ],
  };
  assert.equal(estimateMealFiber(meal), 0.9); // 260 kcal × 1,3/365, Eier ~0
});

// ── Kern-Testfall: realer Log 2026-12-09 (Basmati-Topf, 25 %) → Tendenz ↓ ────
test('owner log 2026-12-09 (basmati pot fraction) shows the down tendency', () => {
  const potMeal = {
    id: '19c4cc59-2817-4c8d-a0c3-d34409a5525d',
    description: 'Basmati Reis mit Eiern (25 % vom Topf)',
    source: 'pot', pot_id: '73361098-abb7-43af-a9e9-2d8a0e41afde', pot_fraction: 0.25,
    kcal: 533, protein: 17.9, carbs: 96.8, fat: 7.9,
  };
  const total = dayFiber([potMeal]);
  assert.ok(total < 2.5, `Tages-Fiber sollte niedrig sein, war ${total}`);
  assert.equal(fiberTendency(total), 'down');
  // Derselbe Topf mit Naturreis muss besser dastehen (Sorte im Namen):
  const totalBrown = dayFiber([{ ...potMeal, description: 'Naturreis Reis mit Eiern (25 % vom Topf)' }]);
  assert.ok(totalBrown > total * 2.5, 'Naturreis-Variante deutlich fiberreicher');
});

test('a fiber-rich day reaches neutral and up', () => {
  const riceBowl = (desc) => ({ description: desc, kcal: 700 });
  const lentilDay = Array.from({ length: 4 }, () => ({ description: 'Linseneintopf mit Vollkornbrot', kcal: 600 }));
  assert.equal(fiberTendency(dayFiber([riceBowl('Naturreis mit Gemüse'), riceBowl('Haferflocken mit Beeren')])), 'neutral');
  assert.equal(fiberTendency(dayFiber(lentilDay)), 'up');
});

// ── Skalierung: fiber reist in scaleMeal mit (Topf-/Portionslogik) ───────────
test('scaleMeal scales fiber_g like every other micro', () => {
  const meal = {
    description: 'Linseneintopf', kcal: 400, protein: 20, carbs: 50, fat: 8, grams: 400,
    micros: { fiber_g: 20, calcium_mg: 100, zinc_mg: 2 },
  };
  const quarter = scaleMeal(meal, 0.25);
  assert.equal(quarter.micros.fiber_g, 5);
  assert.equal(quarter.micros.calcium_mg, 25);
  assert.equal(quarter.kcal, 100);
});

test('dayFiber over several meals sums and rounds to one decimal', () => {
  const meals = [
    { description: 'Basmati Reis mit Eiern (25 % vom Topf)', kcal: 533 }, // 1,9
    { description: 'Apfel', kcal: 80 },                                   // 80 × 2,4/60 = 3,2
  ];
  assert.equal(dayFiber(meals), 5.1);
  assert.equal(dayFiber([]), 0);
});
