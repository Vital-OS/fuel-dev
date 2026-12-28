import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Run the real browser pipeline with deterministic SDK/Canvas boundaries.
const fake = globalThis.__fuelVisionTest = { calls: [], writes: [], canvases: [] };
const bundle = await build({
  entryPoints: [new URL('../src/client/lib/visionScan.js', import.meta.url).pathname],
  bundle: true, write: false, format: 'esm', platform: 'browser',
  define: { 'import.meta.env.VITE_APP_MODE': '"client"' },
  plugins: [{ name: 'sdk-boundaries', setup(b) {
    b.onResolve({ filter: /^(@api|firebase\/ai|\.\/firebase\.js)$/ }, args => ({ path: args.path, namespace: 'fake' }));
    b.onLoad({ filter: /.*/, namespace: 'fake' }, args => ({ contents: args.path === '@api'
      ? 'export const postJson = async (...args) => { globalThis.__fuelVisionTest.writes.push(args); throw Error("Unexpected write"); };'
      : args.path === './firebase.js' ? 'export const vertexAI = {};'
        : `export const SchemaType = Object.fromEntries(['OBJECT','ARRAY','STRING','NUMBER'].map(k => [k,k]));
           export const getGenerativeModel = (ai, config) => { globalThis.__fuelVisionTest.config = config; return {
             generateContent: async input => { globalThis.__fuelVisionTest.calls.push(input); return { response: { text: () => JSON.stringify(globalThis.__fuelVisionTest.response) } }; }
           }; };` }));
  } }],
});
const { analyzeMealImage } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
globalThis.Image = class {
  width = 4000; height = 3000;
  set src(value) { queueMicrotask(() => this.onload()); }
};
globalThis.document = { createElement: () => {
  const canvas = { getContext: () => ({ drawImage() {} }), toDataURL(type, quality) {
    fake.canvases.push({ width: this.width, height: this.height, quality });
    return 'data:image/jpeg;base64,dGVzdA==';
  } }; return canvas;
} };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });

test('photo analysis returns normalized ingredients and micros without writing a meal', async () => {
  fake.response = { name: 'Rice bowl', grams: 300, macros: { kcal: 400, protein: 20, carbs: 60, fat: 9 }, micros: { calcium_mg: 42 }, components: [{ name: 'Rice', qty: '200g gekocht', kcal: 260, carbs: 56 }] };
  const meal = await analyzeMealImage(new Blob(['photo'], { type: 'image/jpeg' }));
  assert.equal(meal.components[0].amount_g, 200);
  assert.equal(meal.components[0].qty_text, '200g gekocht');
  assert.deepEqual(meal.micros, { calcium_mg: 42 });
  assert.deepEqual(fake.writes, []);
  assert.equal(fake.config.generationConfig.responseSchema.properties.components.type, 'ARRAY');
  assert.ok(fake.config.generationConfig.responseSchema.required.includes('components'));
  assert.deepEqual(fake.canvases.at(-1), { width: 1280, height: 960, quality: 0.82 });
  await analyzeMealImage(new Blob(['label']), { scanType: 'label' });
  assert.deepEqual(fake.canvases.at(-1), { width: 2048, height: 1536, quality: 0.92 });
});

test('offline analysis never contacts Gemini; bad responses never become meals', async () => {
  const before = fake.calls.length;
  navigator.onLine = false;
  await assert.rejects(analyzeMealImage(new Blob(['photo'])), /Offline/);
  assert.equal(fake.calls.length, before);
  navigator.onLine = true;
  fake.response = { macros: { kcal: -100 } };
  await assert.rejects(analyzeMealImage(new Blob(['photo'])), /ungültige Nährwerte/);
  assert.deepEqual(fake.writes, []);
});

const offProduct = { code: '9100000104102', product_name: 'Tortelloni mit Rindfleischfüllung', brands: 'Feine Küche', nutriments: { 'energy-kcal_100g': 199, proteins_100g: 8.1, carbohydrates_100g: 30, fat_100g: 4.8 } };
const jsonRes = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const withFetch = async (impl, fn) => { const real = globalThis.fetch; globalThis.fetch = impl; try { return await fn(); } finally { globalThis.fetch = real; } };
const photo = () => new Blob(['photo'], { type: 'image/jpeg' });

test('Packungsfoto: gelesene EAN holt die Werte aus Open Food Facts statt aus der Schätzung', async () => {
  fake.response = { name: 'Tortelloni', brand: 'Feine Küche', barcode: '9100000104102', grams: 250, macros: { kcal: 400, protein: 15, carbs: 55, fat: 12 }, components: [] };
  const meal = await withFetch(async () => jsonRes({ status: 1, product: offProduct }), () => analyzeMealImage(photo()));
  assert.equal(meal.kcal, 497.5);
  assert.equal(meal.barcode, '9100000104102');
  assert.equal(meal.source, 'openfoodfacts');
  assert.equal(meal.grams, 250);
});

test('Packungsfoto: ohne EAN gilt die abgeschriebene Nährwerttabelle, nicht die Schätzung', async () => {
  fake.response = { name: 'Tortelloni', brand: '', grams: 200, macros: { kcal: 300, protein: 10, carbs: 40, fat: 8 }, label_per_100g: { kcal: 199, protein: 8.1, carbs: 30, fat: 4.8 }, components: [] };
  const meal = await withFetch(async () => { throw new Error('kein Netz nötig'); }, () => analyzeMealImage(photo()));
  assert.equal(meal.kcal, 398);
  assert.equal(meal.source, 'label');
  assert.match(meal.notes, /Nährwerttabelle/);
});

test('Teller-Foto ohne Marke: kein Namensabgleich mit Fertiggerichten, Schätzung bleibt markiert', async () => {
  fake.response = { name: 'Spaghetti Bolognese', grams: 350, macros: { kcal: 600, protein: 30, carbs: 70, fat: 20 }, components: [] };
  let fetched = 0;
  const meal = await withFetch(async () => { fetched += 1; return jsonRes({ hits: [] }); }, () => analyzeMealImage(photo()));
  assert.equal(fetched, 0);
  assert.equal(meal.kcal, 600);
  assert.equal(meal.source, 'gemini');
  assert.match(meal.notes, /Geschätzt/);
});
