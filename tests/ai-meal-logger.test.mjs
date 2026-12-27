import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const fake = globalThis.__fuelMealLoggerTest = { calls: 0, responseText: 'not json' };
const bundle = await build({
  entryPoints: [new URL('../src/client/lib/aiMealLogger.js', import.meta.url).pathname],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  define: { 'import.meta.env.VITE_APP_MODE': '"client"' },
  plugins: [{
    name: 'ai-sdk-boundaries',
    setup(b) {
      b.onResolve({ filter: /^(@api|firebase\/ai|\.\/firebase\.js|\.\/aiAvailability\.js|\.\/analytics\/posthog\.js)$/ }, args => ({ path: args.path, namespace: 'fake' }));
      b.onLoad({ filter: /.*/, namespace: 'fake' }, args => {
        if (args.path === '@api') return { contents: 'export const postJson = async () => { throw new Error("Unexpected write"); };' };
        if (args.path === './firebase.js') return { contents: 'export const vertexAI = {};' };
        if (args.path === './aiAvailability.js') return { contents: 'export const assertLegacyAiAvailable = () => {}; export const AI_ENABLED = true;' };
        if (args.path === './analytics/posthog.js') return { contents: 'export const track = () => {}; export const POSTHOG_GLOBAL_KEY = "test";' };
        return { contents: `
          export const SchemaType = Object.fromEntries(['OBJECT', 'ARRAY', 'STRING', 'NUMBER'].map(k => [k, k]));
          export const getGenerativeModel = () => ({
            generateContent: async () => {
              globalThis.__fuelMealLoggerTest.calls += 1;
              return { response: { text: () => globalThis.__fuelMealLoggerTest.responseText } };
            }
          });
        ` };
      });
    },
  }],
});
const { analyzeMealText } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

test('invalid AI JSON uses the friendly error boundary', async () => {
  fake.calls = 0;
  fake.responseText = 'not json';
  await assert.rejects(analyzeMealText('2 Eier'), /Gemini hat eine ungültige Antwort geliefert/);
  assert.equal(fake.calls, 1);
});

test('valid AI JSON is returned unchanged', async () => {
  fake.calls = 0;
  fake.responseText = JSON.stringify({ name: 'Eier', macros: { kcal: 150 } });
  const result = await analyzeMealText('2 Eier');
  assert.equal(result.name, 'Eier');
  assert.equal(fake.calls, 1);
});
