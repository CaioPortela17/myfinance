const { test } = require('node:test');
const assert = require('node:assert/strict');
const { toCents, fromCents, toReais } = require('../src/utils/money');
const { monthRange, lastMonths } = require('../src/utils/dates');

test('converte valores para centavos sem erro de ponto flutuante', () => {
  assert.equal(toCents('0.10') + toCents('0.20'), 30);
  assert.equal(toCents('1234.5'), 123450);
  assert.equal(toCents('-10.05'), -1005);
  assert.equal(toCents(19.99), 1999);
  assert.equal(toCents(null), 0);
});

test('converte centavos de volta para decimal', () => {
  assert.equal(fromCents(123450), '1234.50');
  assert.equal(fromCents(-5), '-0.05');
  assert.equal(toReais(1999), 19.99);
});

test('calcula intervalos de mês corretamente', () => {
  assert.deepEqual(monthRange(2024, 2), { start: '2024-02-01', end: '2024-02-29' });
  assert.deepEqual(lastMonths(2026, 2, 3), [
    { year: 2025, month: 12 },
    { year: 2026, month: 1 },
    { year: 2026, month: 2 },
  ]);
});
