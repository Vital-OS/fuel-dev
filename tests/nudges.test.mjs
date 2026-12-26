import test from 'node:test';
import assert from 'node:assert/strict';
import {
  viennaNow, expectedPctAt, waterNudge, proteinNudge, pickActiveNudge,
  loadCooldowns, markInteracted, NUDGE_COOLDOWN_MS, WAKE_START_HOUR, WAKE_END_HOUR,
} from '../src/client/lib/nudges.js';

test('expectedPctAt: linear über den Wachtag 7-22 Uhr', () => {
  assert.equal(expectedPctAt(6), 0);
  assert.equal(expectedPctAt(WAKE_START_HOUR), 0);
  assert.equal(expectedPctAt(14.5), 50);
  assert.equal(expectedPctAt(WAKE_END_HOUR), 100);
  assert.equal(expectedPctAt(23), 100);
});

test('viennaNow: Wiener Zeit als date/hour/minute', () => {
  // 2026-12-12 22:30 UTC = 23:30 Wien (CET, UTC+1)
  const n = viennaNow(new Date('2026-12-12T22:30:00Z'));
  assert.equal(n.date, '2026-12-12');
  assert.equal(n.hour, 23);
  assert.equal(n.minute, 30);
  // 2026-12-12 23:30 UTC = 00:30 Wien am nächsten Tag
  const n2 = viennaNow(new Date('2026-12-12T23:30:00Z'));
  assert.equal(n2.date, '2026-12-13');
  assert.equal(n2.hour, 0);
});

test('waterNudge: null wenn Ziel erreicht oder auf Kurs', () => {
  assert.equal(waterNudge({ waterMl: 2500, waterGoal: 2500, hour: 10 }), null);
  // 14:30 Uhr → Soll 50 %; 1500/2500 = 60 % → auf Kurs
  assert.equal(waterNudge({ waterMl: 1500, waterGoal: 2500, hour: 14 }), null);
});

test('waterNudge: vormittags Zeit-Kontext, abends Restmenge', () => {
  // 11 Uhr → Soll ~28,6 %; 500/2500 = 20 % → dahinter
  assert.equal(waterNudge({ waterMl: 500, waterGoal: 2500, hour: 11 }), 'hinter dem Plan – es ist schon 11 Uhr');
  // 18 Uhr → Soll ~73 %; 1000/2500 = 40 % → dahinter, Rest gerundet auf 50er
  assert.equal(waterNudge({ waterMl: 1000, waterGoal: 2500, hour: 18 }), 'Noch 1500 ml – gut machbar bis zum Abend');
});

test('waterNudge: Cooldown nach Interaktion (2 h)', () => {
  const now = 1_000_000;
  const n = waterNudge({ waterMl: 0, waterGoal: 2500, hour: 11, cooldownUntil: now + 1000, now });
  assert.equal(n, null);
  const n2 = waterNudge({ waterMl: 0, waterGoal: 2500, hour: 11, cooldownUntil: now - 1, now });
  assert.match(n2, /11 Uhr/);
});

test('proteinNudge: Ziel erreicht oder auf Kurs (abgesenkte Soll-Kurve)', () => {
  assert.equal(proteinNudge({ protein: 150, proteinGoal: 150, hour: 20 }), null);
  // 12 Uhr → Soll 33 % × 0.7 = 23 %; 40/150 = 27 % → auf Kurs
  assert.equal(proteinNudge({ protein: 40, proteinGoal: 150, hour: 12 }), null);
});

test('proteinNudge: nachmittags Restmenge, sonst Zeit-Kontext', () => {
  assert.equal(proteinNudge({ protein: 60, proteinGoal: 150, hour: 17 }), 'Noch 90 g Protein – das schaffst du bis zum Abend');
  assert.equal(proteinNudge({ protein: 10, proteinGoal: 150, hour: 10 }), 'Noch 140 g Protein – es ist schon 10 Uhr');
});

test('pickActiveNudge: max. 1 Nudge, Priorität Wasser > Protein', () => {
  assert.equal(pickActiveNudge({}), null);
  assert.deepEqual(pickActiveNudge({ water: null, protein: 'p' }), { metric: 'protein', text: 'p' });
  assert.deepEqual(pickActiveNudge({ water: 'w', protein: 'p' }), { metric: 'water', text: 'w' });
});

test('markInteracted setzt 2-h-Cooldown pro Metrik', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  const now = 5_000_000;
  const until = markInteracted('water', storage, now);
  assert.equal(until, now + NUDGE_COOLDOWN_MS);
  assert.equal(loadCooldowns(storage).water, now + NUDGE_COOLDOWN_MS);
  markInteracted('protein', storage, now + 1000);
  const c = loadCooldowns(storage);
  assert.equal(c.water, now + NUDGE_COOLDOWN_MS);
  assert.equal(c.protein, now + 1000 + NUDGE_COOLDOWN_MS);
});
