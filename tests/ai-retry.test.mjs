import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withAiRetry } from '../src/client/lib/aiRetry.js';

function captureDebug(t) {
  const previousStorage = globalThis.localStorage;
  const previousDebug = console.debug;
  const logs = [];
  globalThis.localStorage = { getItem: (key) => key === 'fuel:ai-debug' ? '1' : null };
  console.debug = (...args) => logs.push(args);
  t.after(() => {
    console.debug = previousDebug;
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  });
  return logs;
}

test('AI retry debug logs attempts without logging request content', async (t) => {
  const logs = captureDebug(t);
  let calls = 0;
  const result = await withAiRetry(async () => {
    calls += 1;
    if (calls === 1) {
      const error = new Error('network unavailable');
      error.code = 'unavailable';
      throw error;
    }
    return 'ok';
  }, { retries: 1, baseDelayMs: 0 });

  assert.equal(result, 'ok');
  assert.equal(calls, 2);
  assert.ok(logs.some(([event]) => event === '[fuel-ai] request'));
  assert.ok(logs.some(([event]) => event === '[fuel-ai] retry'));
  assert.ok(logs.some(([event]) => event === '[fuel-ai] success'));
  assert.ok(logs.every((args) => !('prompt' in (args[1] || {})) && !('text' in (args[1] || {}))));
});

test('App Check errors keep the friendly message and original cause', async (t) => {
  const logs = captureDebug(t);
  const original = new Error('403 App Check attestation failed');
  original.code = 'permission-denied';

  await assert.rejects(
    withAiRetry(() => { throw original; }, { retries: 0 }),
    (error) => {
      assert.match(error.message, /KI-Freigabe für dieses Gerät/);
      assert.equal(error.cause, original);
      return true;
    },
  );
  assert.ok(logs.some(([, details]) => details?.code === 'permission-denied'));
  assert.ok(logs.some(([event]) => event === '[fuel-ai] failed'));
});
