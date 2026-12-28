import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const fake = globalThis.__fuelOffLoggerTest = { response: {}, writes: [] };
const bundle = await build({
  entryPoints: [new URL('../src/client/lib/aiMealLogger.js', import.meta.url).pathname],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  define: { 'import.meta.env.VITE_APP_MODE': '"client"' },
  plugins: [{
    name: 'boundaries',
    setup(b) {
      b.onResolve({ filter: /^(@api|firebase\/ai|\.\/firebase\.js|\.\/aiAvailability\.js|\.\/analytics\/posthog\.js)$/ }, args => ({ path: args.path, namespace: 'fake' }));
      b.onLoad({ filter: /.*/, namespace: 'fake' }, args => {
        if (args.path === '@api') return { contents: 'export const postJson = async (path, body) => { globalThis.__fuelOffLoggerTest.writes.push({ path, body }); return { ok: true }; };' };
        if (args.path === './firebase.js') return { contents: 'export const vertexAI = {};' };
        if (args.path === './aiAvailability.js') return { contents: 'export const assertLegacyAiAvailable = () => {}; export const AI_ENABLED = true;' };
        if (args.path === './analytics/posthog.js') return { contents: 'export const track = () => {}; export const POSTHOG_GLOBAL_KEY = "test";' };
        return { contents: `
          export const SchemaType = Object.fromEntries(['OBJECT', 'ARRAY', 'STRING', 'NUMBER'].map(k => [k, k]));
          export const getGenerativeModel = () => ({ generateContent: async () => ({ response: { text: () => JSON.stringify(globalThis.__fuelOffLoggerTest.response) } }) });
        ` };
      });
    },
  }],
});
const { resolveMealText } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

const cache = new Map();
globalThis.localStorage = { getItem: (k) => cache.get(k) ?? null, setItem: (k, v) => cache.set(k, v) };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const spar = { code: '9100000104102', product_name: 'Tortelloni mit Rindfleischfüllung', brands: 'Feine Küche', nutriments: { 'energy-kcal_100g': 199, fat_100g: 4.8, carbohydrates_100g: 30, proteins_100g: 8.1 } };
const base = { date: '2026-12-28', catalogItems: [], suppCatalog: [] };

async function withFetch(impl, fn) {
  const real = globalThis.fetch; globalThis.fetch = impl; fake.writes.length = 0; cache.clear();
  try { return await fn(); } finally { globalThis.fetch = real; }
}

test('Freitext-Produkt: Werte kommen aus Open Food Facts, nicht aus der Gemini-Schätzung', async () => {
  fake.response = { name: 'Tortelloni', macros: { kcal: 380, protein: 14, carbs: 50, fat: 11 }, product: { query: 'Tortelloni mit Rindfleisch', brand: 'Spar Feine Küche', grams: 250 } };
  await withFetch(async () => json({ hits: [spar] }), () => resolveMealText({ ...base, rawText: 'Spar Feine Küche Tortelloni mit Rindfleisch 250g' }));
  const meal = fake.writes.find((w) => w.path === '/nutrition/log').body.meal;
  assert.equal(meal.kcal, 497.5);
  assert.equal(meal.barcode, '9100000104102');
  assert.equal(meal.source, 'openfoodfacts');
  assert.equal(meal.grams, 250);
});

test('EAN im Text: keine KI nötig, Werte direkt aus Open Food Facts', async () => {
  fake.response = { name: 'sollte nie gelesen werden' };
  await withFetch(async (u) => { assert.match(String(u), /api\/v2\/product\/9100000104102/); return json({ status: 1, product: spar }); },
    () => resolveMealText({ ...base, rawText: '9100000104102 200g' }));
  const meal = fake.writes.find((w) => w.path === '/nutrition/log').body.meal;
  assert.equal(meal.kcal, 398);
  assert.equal(meal.barcode, '9100000104102');
});

test('Produkt ohne OFF-Treffer: Schätzung bleibt, ist aber als geschätzt markiert', async () => {
  fake.response = { name: 'Tortelloni', macros: { kcal: 380, protein: 14, carbs: 50, fat: 11 }, product: { query: 'Tortelloni Spezial', brand: 'Unbekannt', grams: 250 } };
  await withFetch(async () => json({ hits: [] }), () => resolveMealText({ ...base, rawText: 'Tortelloni Spezial Unbekannt' }));
  const meal = fake.writes.find((w) => w.path === '/nutrition/log').body.meal;
  assert.equal(meal.kcal, 380);
  assert.equal(meal.source, 'gemini');
  assert.match(meal.notes, /Geschätzt/);
});

test('Selbstgekochtes ohne product: unverändert, keine OFF-Abfrage', async () => {
  fake.response = { name: 'Reis mit Gemüse', macros: { kcal: 520, protein: 12, carbs: 90, fat: 9 } };
  let fetched = 0;
  await withFetch(async () => { fetched += 1; return json({ hits: [] }); }, () => resolveMealText({ ...base, rawText: 'Reis mit Gemüse' }));
  assert.equal(fetched, 0);
  const meal = fake.writes.find((w) => w.path === '/nutrition/log').body.meal;
  assert.equal(meal.kcal, 520);
  assert.equal(meal.notes, '');
});
