import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyticsConfig, initAnalytics, track } from '../src/client/lib/analytics/posthog.js';
import { EVENTS } from '../src/client/lib/analytics/events.js';

test('ohne Browser und ohne Key bleibt Fuel Analytics ein No-op', () => {
  assert.equal(analyticsConfig.enabled, false);
  assert.doesNotThrow(() => initAnalytics());
  assert.doesNotThrow(() => track(EVENTS.app_opened));
});

test('Event-Katalog verwendet konsistente snake_case-Namen', () => {
  for (const [name, value] of Object.entries(EVENTS)) {
    assert.equal(value, name);
    assert.match(name, /^[a-z][a-z_]*[a-z]$/);
  }
});
