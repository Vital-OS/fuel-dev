import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FRAME_REMIND_DAYS, pickAnswers, hasAnswers, sameAnswers, changedKeys,
  toMillis, snapshotId, sortSnapshots, frameStatus,
} from '../src/client/lib/fuelFrameLogic.js';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-27T12:00:00Z');
const answers = (over = {}) => ({ whereNow: 'a', howGotHere: 'b', howFeel: 'c', whatWorking: 'd', whatNotWorking: 'e', ...over });
const snap = (daysAgo, over = {}) => ({ id: `s${daysAgo}`, answers: answers(), created_at_iso: new Date(NOW - daysAgo * DAY).toISOString(), ...over });

test('pickAnswers: nur die 5 Felder, getrimmt, Metafelder fallen weg', () => {
  const out = pickAnswers({ whereNow: ' x ', updated_at: { seconds: 1 }, fremd: 'y' });
  assert.deepEqual(Object.keys(out), ['whereNow', 'howGotHere', 'howFeel', 'whatWorking', 'whatNotWorking']);
  assert.equal(out.whereNow, 'x');
  assert.equal(out.howFeel, '');
});

test('hasAnswers / sameAnswers / changedKeys', () => {
  assert.equal(hasAnswers({}), false);
  assert.equal(hasAnswers({ howFeel: '  ' }), false);
  assert.equal(hasAnswers({ howFeel: 'gut' }), true);
  assert.equal(sameAnswers(answers(), { ...answers(), updated_at: 1 }), true);
  assert.deepEqual(changedKeys(answers(), answers({ howFeel: 'neu', whatWorking: 'x' })), ['howFeel', 'whatWorking']);
});

test('toMillis: Timestamp-Formen, ISO, Zahl, Müll', () => {
  assert.equal(toMillis({ toMillis: () => 5 }), 5);
  assert.equal(toMillis({ seconds: 2 }), 2000);
  assert.equal(toMillis('2026-12-27T00:00:00Z'), Date.parse('2026-12-27T00:00:00Z'));
  assert.equal(toMillis(null), null);
  assert.equal(toMillis('kein Datum'), null);
});

test('snapshotId ist zeitlich sortierbar', () => {
  assert.equal(snapshotId(new Date('2026-12-27T12:30:00.123Z')), 'frame_20261227T123000Z');
  assert.ok(snapshotId(new Date('2026-12-28T00:00:00Z')) > snapshotId(new Date('2026-12-27T23:59:59Z')));
});

test('sortSnapshots: neueste zuerst, ohne Zeit ans Ende', () => {
  const list = [snap(10), { id: 'ohne', answers: answers() }, snap(1)];
  assert.deepEqual(sortSnapshots(list).map((s) => s.id), ['s1', 's10', 'ohne']);
});

test('frameStatus: leer, ungesichert, aktuell, fällig', () => {
  assert.equal(frameStatus({ now: NOW }).state, 'empty');
  assert.equal(frameStatus({ draft: answers(), now: NOW }).state, 'unsaved');
  assert.equal(frameStatus({ snapshots: [snap(3)], draft: answers(), now: NOW }).state, 'current');
  assert.equal(frameStatus({ snapshots: [snap(3)], draft: answers({ howFeel: 'neu' }), now: NOW }).state, 'unsaved');
  const due = frameStatus({ snapshots: [snap(FRAME_REMIND_DAYS)], draft: answers(), now: NOW });
  assert.equal(due.state, 'due');
  assert.equal(due.daysSince, FRAME_REMIND_DAYS);
  assert.equal(frameStatus({ snapshots: [snap(FRAME_REMIND_DAYS - 1)], draft: answers(), now: NOW }).state, 'current');
});
