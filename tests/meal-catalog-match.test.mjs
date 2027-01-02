import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogSuggestions, findCatalogMatch } from '../src/client/lib/mealCatalogMatch.js';

const rice = { id: 'rice', name: 'Reis', kcal: 130, protein: 3, carbs: 28, fat: 0 };
test('automatic catalog reuse requires a unique complete exact dish', () => {
  assert.equal(findCatalogMatch([rice], '  REIS  '), rice);
  assert.equal(findCatalogMatch([rice], 'Reis mit Gemüse'), null);
  assert.equal(findCatalogMatch([{ ...rice, name: 'Reis mit Gemüse' }], 'Reis'), null);
  assert.equal(findCatalogMatch([{ ...rice, protein: null }], 'Reis'), null);
  assert.equal(findCatalogMatch([{ ...rice, protein: '' }], 'Reis'), null);
  assert.equal(findCatalogMatch([{ ...rice, fat: -1 }], 'Reis'), null);
});

test('gefaltete Namen: Plural und Synonyme bleiben erhalten, Mengen bleiben getrennt', () => {
  const semmel = { id: 'semmel', name: 'Käsleberkäsesemmel', kcal: 380, protein: 15, carbs: 30, fat: 18 };
  assert.equal(findCatalogMatch([semmel], '2 Käsleberkäsesemmeln'), null);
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

test('automatic lookup and suggestions cannot drop or replace amounts', () => {
  const eggs = { ...rice, name: '2 Freilandeier mit Speck' };
  const ten = { ...rice, name: '10 Freilandeier mit Speck' };
  assert.equal(findCatalogMatch([eggs], ten.name), null);
  assert.equal(findCatalogMatch([eggs, ten], ten.name), ten);
  assert.equal(findCatalogMatch([eggs], 'Freilandeier mit Speck'), null);
  assert.deepEqual(catalogSuggestions([eggs], '10 Freilandeier'), []);
  assert.equal(catalogSuggestions([eggs, ten], '10 Frei')[0].value, ten.name);
  assert.equal(findCatalogMatch([rice], '250 g Reis'), null);
  assert.equal(catalogSuggestions([rice], '2× Rei')[0].value, '2× Reis');
});
