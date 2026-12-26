import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStreak, weekKeyOf, loadFreezes, saveFreezes, STREAK_FREEZE_KEY,
} from '../src/client/lib/streaks.js';

const days = (metByDate) => Object.entries(metByDate).map(([date, met]) => ({ date, met }));

test('weekKeyOf: Montag der ISO-Woche (Mo-So)', () => {
  assert.equal(weekKeyOf('2026-12-12'), '2026-12-07'); // Samstag → Montag
  assert.equal(weekKeyOf('2026-12-07'), '2026-12-07'); // Montag bleibt
  assert.equal(weekKeyOf('2026-12-13'), '2026-12-07'); // Sonntag → selber Montag
  assert.equal(weekKeyOf('2026-12-14'), '2026-12-14'); // nächste Woche
});

test('computeStreak: laufende Serie rückwärts ab heute', () => {
  const s = computeStreak(days({
    '2026-12-10': true, '2026-12-11': true, '2026-12-12': true,
  }), { today: '2026-12-12' });
  assert.equal(s.current, 3);
  assert.equal(s.best, 3);
});

test('computeStreak: unerfüllter heutiger Tag bricht nicht', () => {
  const s = computeStreak(days({
    '2026-12-10': true, '2026-12-11': true, '2026-12-12': false,
  }), { today: '2026-12-12' });
  assert.equal(s.current, 2); // heute offen → Serie der Vortage
  assert.equal(s.best, 2);
});

test('computeStreak: Lücke beendet die Serie, Bestwert bleibt', () => {
  const s = computeStreak(days({
    '2026-12-01': true, '2026-12-02': true, '2026-12-03': true,
    '2026-12-04': false,
    '2026-12-05': true, '2026-12-06': true, '2026-12-07': false,
  }), { today: '2026-12-07' });
  assert.equal(s.current, 2); // heute offen → skip, 06+05 true, 04 Lücke → Stopp
  assert.equal(s.best, 3); // längste Folge ohne Freeze
});

test('computeStreak: Serie nach Lücke zählt ab letztem Misserfolg', () => {
  const s = computeStreak(days({
    '2026-12-04': false, '2026-12-05': true, '2026-12-06': true, '2026-12-07': false,
  }), { today: '2026-12-07' });
  assert.equal(s.current, 2);
  assert.equal(s.best, 2);
});

test('computeStreak: Freeze fängt genau einen verpassten Tag der Woche auf', () => {
  // Woche ab 2026-12-07: 08 true, 09 false (gefrostet), 10 true, 11 false → stop
  const s = computeStreak(days({
    '2026-12-08': true, '2026-12-09': false, '2026-12-10': true, '2026-12-11': false,
  }), { today: '2026-12-11', freeze: { weekKey: '2026-12-07', used: false } });
  assert.equal(s.current, 2); // 11 heute skip, 10 true, 09 gefrostet, 08 true
  assert.equal(s.freezeUsed, true);
  assert.equal(s.freezeWeek, '2026-12-07');
});

test('computeStreak: Freeze greift nur einmal pro Woche und nur in seiner Woche', () => {
  const entries = days({
    '2026-12-08': false, '2026-12-09': false, '2026-12-10': true, '2026-12-11': false,
  });
  const s = computeStreak(entries, { today: '2026-12-11', freeze: { weekKey: '2026-12-07', used: false } });
  assert.equal(s.current, 1); // 10 true, 09 zweiter Miss → Stopp (Freeze nur 1×)
  // Freeze aus anderer Woche greift nicht
  const s2 = computeStreak(entries, { today: '2026-12-11', freeze: { weekKey: '2026-11-30', used: false } });
  assert.equal(s2.current, 1);
  assert.equal(s2.freezeUsed, false);
  // bereits verbrauchter Freeze greift nicht
  const s3 = computeStreak(entries, { today: '2026-12-11', freeze: { weekKey: '2026-12-07', used: true } });
  assert.equal(s3.current, 1);
  assert.equal(s3.freezeUsed, false);
});

test('computeStreak: history hält die letzten 14 Tage', () => {
  const met = {};
  for (let i = 0; i < 20; i++) {
    const d = new Date(Date.UTC(2026, 11, i + 1, 12));
    met[d.toISOString().slice(0, 10)] = i % 2 === 0;
  }
  const s = computeStreak(days(met), { today: '2026-12-20' });
  assert.equal(s.history.length, 14);
  assert.equal(s.history[0].date, '2026-12-07');
  assert.equal(s.history[13].date, '2026-12-20');
});

test('loadFreezes/saveFreezes mit injizierbarem Storage', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  assert.deepEqual(loadFreezes(storage), {});
  saveFreezes({ water: { weekKey: '2026-12-07', used: true } }, storage);
  assert.deepEqual(loadFreezes(storage), { water: { weekKey: '2026-12-07', used: true } });
  mem.set(STREAK_FREEZE_KEY, '{kaputt');
  assert.deepEqual(loadFreezes(storage), {}); // kaputtes JSON → leer
});
