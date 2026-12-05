import test from 'node:test';
import assert from 'node:assert/strict';
import { findCatalogMatch } from '../src/client/lib/mealCatalogMatch.js';

const rice = { id: 'rice', name: 'Reis', kcal: 130, protein: 3, carbs: 28, fat: 0 };
test('automatic catalog reuse requires a unique complete exact dish', () => {
  assert.equal(findCatalogMatch([rice], '  REIS  '), rice);
  assert.equal(findCatalogMatch([rice], 'Reis mit Gemüse'), null);
  assert.equal(findCatalogMatch([{ ...rice, name: 'Reis mit Gemüse' }], 'Reis'), null);
  assert.equal(findCatalogMatch([{ ...rice, protein: null }], 'Reis'), null);
  assert.equal(findCatalogMatch([{ ...rice, protein: '' }], 'Reis'), null);
  assert.equal(findCatalogMatch([{ ...rice, fat: -1 }], 'Reis'), null);
});

test('gefaltete Namen: Mengen- und Pluralvarianten treffen denselben Eintrag', () => {
  const semmel = { id: 'semmel', name: 'Käsleberkäsesemmel', kcal: 380, protein: 15, carbs: 30, fat: 18 };
  assert.equal(findCatalogMatch([semmel], '2 Käsleberkäsesemmeln'), semmel);
  assert.equal(findCatalogMatch([semmel], 'Käsleberkäsesemmeln'), semmel);
  assert.equal(findCatalogMatch([semmel], 'käsleberkäsesemmel'), semmel);
  // Synonym-Faltung wie in der Küche: "Vollmilch" ist die Katalog-"Milch"
  const milk = { id: 'milk', name: 'Milch', kcal: 64, protein: 3.3, carbs: 4.7, fat: 3.5 };
  assert.equal(findCatalogMatch([milk], 'Vollmilch'), milk);
});

test('historische Duplikate: bester Eintrag statt Abwinken — verified vor use_count', () => {
  const dup = [{ ...rice, id: 'verified', use_count: 0, verified_at: '2026-12-01' }, { ...rice, id: 'other', use_count: 1 }];
  assert.equal(findCatalogMatch([rice, ...dup], 'Reis').id, 'verified');
  const plain = findCatalogMatch([{ ...rice, id: 'a', use_count: 1 }, { ...rice, id: 'b', use_count: 9 }], 'Reis');
  assert.equal(plain.id, 'b');
  // unvollständige Duplikate nehmen nicht an der Auswahl teil
  assert.equal(findCatalogMatch([rice, { ...rice, id: 'broken', kcal: null }], 'Reis').id, 'rice');
});
