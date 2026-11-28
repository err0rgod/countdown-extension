/**
 * Unit tests for the pure modules (lib/countdown.js, lib/focus.js,
 * lib/defaults.js). Run: node tests/run-tests.mjs  (or: bun tests/run-tests.mjs)
 */

import assert from 'node:assert/strict';
import { resolveTargetDate, computeRemaining, formatRemaining, pad2 } from '../lib/countdown.js';
import { initialFocusState, focusRemainingMs, transition, formatClock } from '../lib/focus.js';
import { DEFAULT_SETTINGS } from '../lib/defaults.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (err) {
    console.error(`FAIL ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// --- resolveTargetDate ---

test('resolveTargetDate falls back to next Jan 1 local when empty', () => {
  const now = new Date(2026, 5, 15, 12, 0, 0);
  const target = resolveTargetDate({ ...DEFAULT_SETTINGS, targetDate: '' }, now);
  assert.deepEqual(target, new Date(2027, 0, 1, 0, 0, 0, 0));
});

test('resolveTargetDate falls back on unparseable input', () => {
  const now = new Date(2026, 5, 15);
  const target = resolveTargetDate({ ...DEFAULT_SETTINGS, targetDate: 'not-a-date' }, now);
  assert.deepEqual(target, new Date(2027, 0, 1));
});

test('resolveTargetDate honors a valid custom ISO date', () => {
  const iso = '2026-12-25T09:00:00.000Z';
  const target = resolveTargetDate({ ...DEFAULT_SETTINGS, targetDate: iso });
  assert.equal(target.getTime(), Date.parse(iso));
});

// --- computeRemaining ---

test('computeRemaining breaks time into days/hours/minutes/seconds', () => {
  const now = new Date(0);
  const target = new Date(((2 * 86400) + (3 * 3600) + (4 * 60) + 5) * 1000);
  assert.deepEqual(computeRemaining(target, now), {
    ms: target.getTime(), days: 2, hours: 3, minutes: 4, seconds: 5, done: false,
  });
});

test('computeRemaining reports done at exactly zero', () => {
  const t = new Date(10_000);
  assert.equal(computeRemaining(t, t).done, true);
});

test('computeRemaining reports done when target is in the past', () => {
  const r = computeRemaining(new Date(0), new Date(5000));
  assert.equal(r.done, true);
  assert.equal(r.days, 0);
});

test('computeRemaining floors partial seconds', () => {
  const r = computeRemaining(new Date(59_900), new Date(0));
  assert.deepEqual([r.minutes, r.seconds], [0, 59]);
});

// --- formatRemaining ---

test('formatRemaining full format omits days segment at zero days', () => {
  const r = { ms: (3 * 3600 + 4 * 60 + 5) * 1000, days: 0, hours: 3, minutes: 4, seconds: 5, done: false };
  assert.equal(formatRemaining(r, { format: 'full', showSeconds: true }), '03:04:05');
});

test('formatRemaining full format includes days and honors showSeconds=false', () => {
  const r = { ms: 0, days: 12, hours: 3, minutes: 4, seconds: 5, done: false };
  assert.equal(formatRemaining(r, { format: 'full', showSeconds: false }), '12d 03:04');
});

test('formatRemaining days format rounds up the partial final day', () => {
  const r = { ms: (10 * 86400 + 3600) * 1000, days: 10, hours: 1, minutes: 0, seconds: 0, done: false };
  assert.equal(formatRemaining(r, { format: 'days' }), '11 days');
});

test('formatRemaining days format singularizes one day', () => {
  const r = { ms: 3_600_000, days: 0, hours: 1, minutes: 0, seconds: 0, done: false };
  assert.equal(formatRemaining(r, { format: 'days' }), '1 day');
});

test('formatRemaining days format shows 0 days when done', () => {
  const r = { ms: 0, days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  assert.equal(formatRemaining(r, { format: 'days' }), '0 days');
});

// --- focus state machine ---

const MIN = 60_000;

test('start runs for the full duration from now', () => {
  const s = transition(initialFocusState(25 * MIN), 'start', 1000, 25 * MIN);
  assert.deepEqual(s, { status: 'running', endTime: 1000 + 25 * MIN, remainingMs: 25 * MIN });
});

test('pause freezes the remaining time; resume re-arms the deadline', () => {
  const started = transition(initialFocusState(25 * MIN), 'start', 0, 25 * MIN);
  const paused = transition(started, 'pause', 10 * MIN);
  assert.deepEqual(paused, { status: 'paused', endTime: null, remainingMs: 15 * MIN });
  const resumed = transition(paused, 'resume', 60 * MIN);
  assert.deepEqual(resumed, { status: 'running', endTime: 75 * MIN, remainingMs: 15 * MIN });
});

test('pause is a no-op unless running', () => {
  const idle = initialFocusState(25 * MIN);
  assert.equal(transition(idle, 'pause', 0), idle);
});

test('tick transitions to done at the deadline, never before', () => {
  const started = transition(initialFocusState(25 * MIN), 'start', 0, 25 * MIN);
  assert.equal(transition(started, 'tick', 25 * MIN - 1), started);
  const done = transition(started, 'tick', 25 * MIN);
  assert.deepEqual(done, { status: 'done', endTime: null, remainingMs: 0 });
});

test('reset returns to idle with the given duration', () => {
  const started = transition(initialFocusState(25 * MIN), 'start', 0, 25 * MIN);
  assert.deepEqual(transition(started, 'reset', 123, 5 * MIN), initialFocusState(5 * MIN));
});

test('focusRemainingMs clamps running overrun to zero', () => {
  const started = transition(initialFocusState(25 * MIN), 'start', 0, 25 * MIN);
  assert.equal(focusRemainingMs(started, 26 * MIN), 0);
});

test('formatClock renders mm:ss and h:mm:ss', () => {
  assert.equal(formatClock(25 * MIN), '25:00');
  assert.equal(formatClock(65 * MIN), '1:05:00');
  assert.equal(formatClock(999), '00:01'); // sub-second remainder rounds up
});

console.log(`\n${passed} passed, ${process.exitCode ? 'FAILURES' : '0 failures'}`);
