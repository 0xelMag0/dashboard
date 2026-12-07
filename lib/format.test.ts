import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withSymbol, fillMissingDays, groupThousands, parsePage, parsePageSize } from './format.ts';

const days = (rows: { day: string; volume: number }[]) => fillMissingDays(rows).map((row) => row.day);

test('fills quiet days with zero volume', () => {
  const filled = fillMissingDays([
    { day: '2026-01-01', volume: 5 },
    { day: '2026-01-04', volume: 7 },
  ]);
  assert.deepEqual(filled.map((row) => row.volume), [5, 0, 0, 7]);
});

test('returns an empty list for no rows', () => {
  assert.deepEqual(fillMissingDays([]), []);
});

test('crosses a year boundary', () => {
  assert.deepEqual(days([{ day: '2025-12-30', volume: 1 }, { day: '2026-01-02', volume: 1 }]), [
    '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02',
  ]);
});

test('includes a leap day', () => {
  assert.ok(days([{ day: '2024-02-28', volume: 1 }, { day: '2024-03-01', volume: 1 }]).includes('2024-02-29'));
});

test('parsePage accepts a positive safe integer', () => {
  assert.equal(parsePage('3'), 3);
});

test('parsePage falls back to page 1 for anything else', () => {
  const invalid = [undefined, ['2', '3'], '0', '-5', '1.5', 'abc', '', '1e21', '9007199254740993', '1000001'];
  for (const value of invalid) assert.equal(parsePage(value), 1, String(value));
});

test('parsePageSize accepts only the offered sizes', () => {
  for (const size of [10, 25, 50, 100]) assert.equal(parsePageSize(String(size)), size);
  for (const value of [undefined, ['10', '25'], '7', '0', 'abc', '', '1e2', '25.0']) assert.equal(parsePageSize(value), 50, String(value));
});

test('returns rows unchanged when a day cannot be parsed', () => {
  const rows = [{ day: '0000-00-00', volume: 1 }];
  assert.deepEqual(fillMissingDays(rows), rows);
});

test('groups every three digits with commas', () => {
  for (const [input, expected] of [['3', '3'], ['3123', '3,123'], ['3123123', '3,123,123'], ['3123123123123', '3,123,123,123,123']]) {
    assert.equal(groupThousands(input), expected);
  }
});

test('divides before formatting and prefixes the symbol', () => {
  assert.equal(withSymbol('3300000', '$', 33), '$100,000');
  assert.equal(withSymbol('1000', '$'), '$1,000');
});

test('leaves a non-numeric value unchanged', () => {
  assert.equal(withSymbol('n/a', '$'), 'n/a');
  assert.equal(groupThousands('n/a'), 'n/a');
});
