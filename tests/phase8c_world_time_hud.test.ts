import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { formatDate, formatFullNumericDate, getGameCalendarParts } from '../src/engine/simulation';
import { BASE_DAY_DURATION_MS, WORLD_TIME_SPEEDS, formatGameClock } from '../src/engine/worldTime';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}`);
    console.error(err);
  }
}

test('360-day calendar boundary conversions match DD/MM/YYYY and Năm X · Tháng Y · Ngày Z', () => {
  assert.deepEqual(getGameCalendarParts(1), { year: 1, month: 1, dayOfMonth: 1 });
  assert.equal(formatFullNumericDate(1), '01/01/0001');
  assert.equal(formatDate(1), 'Năm 1 · Tháng 1 · Ngày 1');

  assert.deepEqual(getGameCalendarParts(30), { year: 1, month: 1, dayOfMonth: 30 });
  assert.equal(formatFullNumericDate(30), '30/01/0001');

  assert.deepEqual(getGameCalendarParts(31), { year: 1, month: 2, dayOfMonth: 1 });
  assert.equal(formatFullNumericDate(31), '01/02/0001');

  assert.deepEqual(getGameCalendarParts(360), { year: 1, month: 12, dayOfMonth: 30 });
  assert.equal(formatFullNumericDate(360), '30/12/0001');
  assert.equal(formatDate(360), 'Năm 1 · Tháng 12 · Ngày 30');

  assert.deepEqual(getGameCalendarParts(361), { year: 2, month: 1, dayOfMonth: 1 });
  assert.equal(formatFullNumericDate(361), '01/01/0002');
  assert.equal(formatDate(361), 'Năm 2 · Tháng 1 · Ngày 1');

  assert.deepEqual(getGameCalendarParts(360000), { year: 1000, month: 12, dayOfMonth: 30 });
  assert.equal(formatFullNumericDate(360000), '30/12/1000');
});

test('Safe handling for zero, negative, fractional, and non-finite day numbers', () => {
  assert.equal(formatFullNumericDate(0), '01/01/0001');
  assert.equal(formatFullNumericDate(-15), '01/01/0001');
  assert.equal(formatFullNumericDate(32.9), '02/02/0001');
  assert.equal(formatFullNumericDate(Number.NaN), '01/01/0001');
});

test('Stage 8A world time constants and clock format remain intact', () => {
  assert.equal(BASE_DAY_DURATION_MS, 6 * 60 * 60 * 1000);
  assert.deepEqual([...WORLD_TIME_SPEEDS], [0.25, 0.5, 1, 2, 4, 8, 12, 18, 24, 36, 48, 60, 72]);
  assert.equal(formatGameClock(0), '00:00:00');
  assert.equal(formatGameClock(0.5), '12:00:00');
});

test('CharacterStatusBar displays full date without truncate class and exposes tooltip', () => {
  const filePath = path.resolve(process.cwd(), 'src/components/ui/CharacterStatusBar.tsx');
  const src = fs.readFileSync(filePath, 'utf8');
  assert.ok(src.includes('dateTooltip'), 'CharacterStatusBar should accept dateTooltip prop');
  assert.ok(src.includes('whitespace-nowrap font-mono'), 'Date span should never truncate');
  assert.ok(!src.includes('truncate text-[11px] text-[#e5e9ee]'), 'Old truncating date class must be removed');
});

console.log(`\nWorld Time HUD Tests: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
