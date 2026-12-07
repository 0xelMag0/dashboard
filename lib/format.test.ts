import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withSymbol, groupThousands, parsePage, parsePageSize } from './format.ts';

test('parsePage accepts a positive safe integer', () => {
  assert.equal(parsePage('3'), 3);
  assert.equal(parsePage('500000'), 500_000);
});

test('parsePage falls back to page 1 for anything else', () => {
  const invalid = [undefined, ['2', '3'], '0', '-5', '1.5', 'abc', '', '1e21', '9007199254740993', '500001'];
  for (const value of invalid) assert.equal(parsePage(value), 1, String(value));
});

test('parsePageSize accepts only the offered sizes', () => {
  for (const size of [10, 25, 50, 100]) assert.equal(parsePageSize(String(size)), size);
  for (const value of [undefined, ['10', '25'], '7', '0', 'abc', '', '1e2', '25.0']) assert.equal(parsePageSize(value), 10, String(value));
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
