import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { overlapScore, searchOffProducts, findOffProduct, offMealFields } from '../src/client/lib/offProducts.js';

const cache = new Map();
globalThis.localStorage = { getItem: (k) => cache.get(k) ?? null, setItem: (k, v) => cache.set(k, v) };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; cache.clear(); });

const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const nutr = (kcal, f, kh, ew) => ({ 'energy-kcal_100g': kcal, fat_100g: f, carbohydrates_100g: kh, proteins_100g: ew });
const sparApi = { code: '9100000104102', product_name: 'Tortelloni mit Rindfleischfüllung', brands: 'Feine Küche', nutriments: nutr(199, 4.8, 30, 8.1) };
const rewe = { code: '4337256882736', product_name: 'Rindfleisch Tortelloni', brands: ['xx:rewe-beste-wahl'], nutriments: nutr(219, 5.8, 30.7, 9.9) };

test('overlapScore: Präfix-Match deckt Komposita ab, fremde Produkte fallen durch', () => {
  assert.equal(overlapScore('tortelloni rindfleisch', 'Tortelloni mit Rindfleischfüllung Feine Küche'), 1);
  assert.ok(overlapScore('tortelloni rindfleisch spar', 'Tortelloni Käse Lidl') < 0.5);
});

test('searchOffProducts: nutzt search-a-licious, nicht cgi/search.pl, und ordnet nach Überlappung', async () => {
  const urls = [];
  globalThis.fetch = async (u) => { urls.push(String(u)); return json({ hits: [rewe, { ...sparApi }] }); };
  const res = await searchOffProducts('tortelloni rindfleisch feine küche', 5);
  assert.match(urls[0], /^https:\/\/search\.openfoodfacts\.org\/search\?q=/);
  assert.ok(urls.every((u) => !u.includes('cgi/search.pl')));
  assert.equal(res[0].barcode, '9100000104102');
  assert.equal(res[0].brand, 'Feine Küche');
});

test('searchOffProducts: OFF-Sperre (HTML/503) liefert leer statt zu werfen', async () => {
  globalThis.fetch = async () => new Response('<html>Account</html>', { status: 503, headers: { 'content-type': 'text/html' } });
  assert.deepEqual(await searchOffProducts('tortelloni'), []);
});

test('findOffProduct: gültige EAN schlägt den Namen, Werte pro 100 g', async () => {
  globalThis.fetch = async (u) => {
    assert.match(String(u), /api\/v2\/product\/9100000104102/);
    return json({ status: 1, product: sparApi });
  };
  const p = await findOffProduct({ query: 'egal', barcode: '9100000104102' });
  assert.equal(p.barcode, '9100000104102');
  assert.deepEqual(p.per100, { kcal: 199, protein: 8.1, carbs: 30, fat: 4.8 });
});

test('findOffProduct: ungültige Prüfziffer fällt auf den Namen zurück, schwacher Treffer wird verworfen', async () => {
  globalThis.fetch = async () => json({ hits: [rewe] });
  assert.equal(await findOffProduct({ query: 'Tortelloni Rindfleisch', brand: 'Spar Feine Küche', barcode: '9100000104103' }), null);
});

test('offMealFields: rechnet auf Gramm um, skaliert Mikros mit und hält EAN/Quelle fest', () => {
  const product = { name: 'Tortelloni mit Rindfleischfüllung', brand: 'Feine Küche', barcode: '9100000104102', per100: { kcal: 199, protein: 8.1, carbs: 30, fat: 4.8 } };
  const f = offMealFields(product, 250, { oldKcal: 400, micros: { iron_mg: 4 } });
  assert.equal(f.kcal, 497.5);
  assert.equal(f.protein, 20.3);
  assert.equal(f.carbs, 75);
  assert.equal(f.fat, 12);
  assert.equal(f.barcode, '9100000104102');
  assert.equal(f.source, 'openfoodfacts');
  assert.equal(f.grams, 250);
  assert.match(f.notes, /EAN 9100000104102/);
  assert.equal(f.scaledMicros.iron_mg, 5);
});
