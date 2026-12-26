import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, findCatalogItem, searchCatalog, recentItemNames } from '../src/client/lib/shoppingCatalog.js';
import { CATEGORIES, matchKey } from '../src/client/lib/kitchenLogic.js';

test('Katalog: jede Kategorie gültig, matchKey eindeutig — Antippen findet nie zwei', () => {
  const keys = new Set(CATEGORIES.map((c) => c.key));
  assert.ok(CATALOG.length >= 100, 'Katalog sollte die Supermarkt-Essentials abdecken');
  const seen = new Set();
  for (const it of CATALOG) {
    assert.ok(keys.has(it.category), `Unbekannte Kategorie: ${it.name}`);
    const k = matchKey(it.name);
    assert.ok(k, `Kein matchKey für ${it.name}`);
    assert.ok(!seen.has(k), `matchKey-Duplikat im Katalog: ${it.name} (${k})`);
    seen.add(k);
  }
});

test('findCatalogItem: Plural, Umlaute, Synonyme und Mengen falten auf den Eintrag', () => {
  assert.equal(findCatalogItem('Tomaten')?.name, 'Tomaten');
  assert.equal(findCatalogItem('bananen')?.name, 'Bananen');
  assert.equal(findCatalogItem('Gurke')?.name, 'Gurken');
  assert.equal(findCatalogItem('2 Äpfel')?.name, 'Äpfel');
  assert.equal(findCatalogItem('Vollmilch 3,5 %')?.name, 'Milch');
  assert.equal(findCatalogItem('es gibt das nicht'), null);
  assert.equal(findCatalogItem('Mandeldrink')?.category, 'milch_eier');
});

test('searchCatalog: Präfix schlägt Teilstring, ab 2 Zeichen, Limit hält', () => {
  assert.deepEqual(searchCatalog(''), []);
  assert.deepEqual(searchCatalog('m'), []);
  const tomat = searchCatalog('tomat');
  assert.equal(tomat[0].name, 'Tomaten');
  assert.ok(tomat.every((s) => s.name.toLowerCase().includes('tomat') || matchKey(s.name).includes(matchKey('tomat'))));
  // Präfix schlägt Teilstring: "Milch" (Präfix) vor "Kokosmilch" (Teilstring).
  const milch = searchCatalog('milch');
  assert.equal(milch[0].name, 'Milch');
  assert.ok(milch.some((s) => s.name === 'Kokosmilch'));
  assert.equal(searchCatalog('zzzz').length, 0);
  assert.equal(searchCatalog('ei', { limit: 3 }).length <= 3, true);
  assert.deepEqual(searchCatalog('e', { limit: 3 }), []); // unter 2 Zeichen: kein Rauschen
  assert.equal(searchCatalog('ei')[0].name, 'Eier');
});

test('recentItemNames: jüngste zuerst, matchKey-dedupliziert, auf Limit gekappt', () => {
  const shopping = [
    { name: 'Vollmilch', done: true, done_at: '2026-12-04T12:00:00.000Z' },
    { name: 'Tomaten', done: false, created_at: '2026-12-04T13:00:00.000Z' },
  ];
  const receipts = [
    { date: '2026-12-03', items: [{ name: 'Bananen' }, { name: 'Vollmilch' }] },
    { date: '2026-12-02', items: [{ name: 'Kaffee' }] },
  ];
  const names = recentItemNames({ shopping, receipts, limit: 5 });
  // Jüngstes Vorkommen zuerst: Tomaten 13:00 vor Vollmilch 12:00; der ältere
  // Bon-Treffer "Vollmilch" dedupliziert auf den jüngsten Zettel-Namen.
  assert.deepEqual(names, ['Tomaten', 'Vollmilch', 'Bananen', 'Kaffee']);
  assert.equal(recentItemNames({ shopping, receipts, limit: 1 }).length, 1);
  assert.deepEqual(recentItemNames({}), []);
});
