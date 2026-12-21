import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateBudget, decimal, money, scenarioLine } from '../src/lib/budget-math';
import {
  detailedBudgetSchema, lineSchema, ruleSchema, type BudgetLine, type RateRule, type ResearchBudget,
} from '../src/lib/budget-model';

const line = (fields: Partial<BudgetLine> = {}) => lineSchema.parse({
  id: 'assistant', name: 'Research assistant', category: 'Personnel', unit: 'person-month',
  quantity: '1', indirect: false, currency: 'BDT', ...fields,
});
const rule = (kind: RateRule['kind'], percent: string, categories = ['Personnel'], fields: Partial<RateRule> = {}) =>
  ruleSchema.parse({ id: kind, name: kind, kind, percent, categories, assumption: 'Illustrative test rate', ...fields });
const budget = (lines: BudgetLine[], available?: string, rules: RateRule[] = []): ResearchBudget =>
  detailedBudgetSchema.parse({ version: 2, lines, rules, available, evidence: [] });

test('explicit durations and frequencies multiply unit costs, not recorded expenses or requests', () => {
  const result = calculateBudget(budget([
    line({ quantity: '2', duration: '3', durationUnit: 'months', unitCost: '15000', requested: '85000', actual: '81000' }),
    line({ id: 'travel', category: 'Travel', unit: 'trip', quantity: '5', frequency: '2', unitCost: '1200',
      requested: '11000', actual: '13000' }),
  ], '100000'), 'BDT');
  assert.deepEqual(result.lines.map(l => l.total), [9_000_000n, 1_200_000n]);
  assert.equal(result.total, 10_200_000n);
  assert.equal(result.requested, 9_600_000n);
  assert.equal(result.actual, 9_400_000n);
  assert.equal(result.available, 10_000_000n);
  assert.equal(result.remaining, 600_000n);
  assert.equal(result.gap, 200_000n);
  assert.equal(result.actualIncomplete || result.requestedIncomplete || result.incomplete, false);
});

test('true zeros, unavailable funding, unpriced lines and incomplete spending stay distinct', () => {
  const known = line({ unitCost: '0', requested: '0', actual: '0' });
  const zero = calculateBudget(budget([known], '0'), 'BDT');
  assert.equal(zero.incomplete || zero.actualIncomplete || zero.requestedIncomplete, false);
  assert.equal(zero.gap, 0n);
  assert.equal(zero.remaining, 0n);
  const partial = calculateBudget(budget([known, line({ id: 'unknown' }), line({ id: 'counted', unitCost: '5.20' })], '50'), 'BDT');
  assert.deepEqual(partial.lines.map(l => l.total), [0n, undefined, 520n]);
  assert.deepEqual(partial.categories, [{ name: 'Personnel', total: 520n, incomplete: true }]);
  assert.equal(partial.incomplete && partial.actualIncomplete && partial.requestedIncomplete, true);
  assert.equal(partial.total, 520n);
  assert.equal(partial.remaining, undefined);
  assert.equal(partial.gap, undefined);
  const noFundingRecord = calculateBudget(budget([known]), 'BDT');
  assert.equal(noFundingRecord.available, undefined);
  assert.equal(noFundingRecord.remaining, undefined);
  assert.equal(noFundingRecord.gap, undefined);
});

test('funding gap and remaining funds have independent signs and completeness', () => {
  const overspent = calculateBudget(budget([line({ unitCost: '70', actual: '120' })], '100'), 'BDT');
  assert.equal(overspent.gap, -3000n);
  assert.equal(overspent.remaining, -2000n);
  const unpriced = calculateBudget(budget([line({ actual: '60' })], '100'), 'BDT');
  assert.equal(unpriced.gap, undefined);
  assert.equal(unpriced.remaining, 4000n);
  const noActual = calculateBudget(budget([line({ unitCost: '90' })], '100'), 'BDT');
  assert.equal(noActual.gap, -1000n);
  assert.equal(noActual.remaining, undefined);
});

test('line rounding is half up only at the end, with whole yen and exact large integers', () => {
  const small = line({ unitCost: '0.01', quantity: '0.5', duration: '3', durationUnit: 'months' });
  assert.equal(calculateBudget(budget([small]), 'BDT').total, 2n);
  const yen = line({ currency: 'JPY', unitCost: '1', quantity: '0.5' });
  assert.equal(calculateBudget(budget([yen]), 'JPY').total, 1n);
  const legacy = line({ id: 'legacy-study', currency: 'JPY', unitCost: '12.50', legacyAmount: '12.50' });
  assert.equal(calculateBudget(budget([legacy]), 'JPY').total, 13n);
  const huge = line({ unitCost: '9999999999999.99', quantity: '999999999' });
  const result = calculateBudget(budget([huge]), 'BDT');
  assert.equal(result.total, 999999998999999000000001n);
  assert.equal(decimal(result.total, 'BDT'), '9999999989999990000000.01');
  assert.equal(money(result.total, 'BDT'), 'BDT 9,999,999,989,999,990,000,000.01');
  assert.equal(decimal(-1n, 'EUR'), '-0.01');
  assert.equal(money(-1n, 'USD'), '-USD 0.01');
  assert.equal(decimal(125n, 'JPY'), '125');
  assert.equal(money(12500n, 'JPY'), 'JPY 12,500');
});

test('FX uses only the saved direction and target and never replaces source amounts', () => {
  const foreign = line({
    currency: 'USD', quantity: '0.5', unitCost: '0.01', actual: '0.03', requested: '0.04',
    rate: { from: 'USD', to: 'BDT', value: '100.0000000001', source: 'Test rate', date: '2025-02-01', origin: 'manual' },
  });
  const input = budget([foreign], '10');
  const original = structuredClone(input);
  const values = calculateBudget(input, 'BDT');
  assert.equal(values.total, 50n);
  assert.equal(values.actual, 300n);
  assert.equal(values.requested, 400n);
  assert.equal(values.remaining, 700n);
  assert.deepEqual(input, original);
  for (const unresolved of [
    calculateBudget(input, 'EUR'),
    calculateBudget(budget([{ ...foreign, rate: undefined }]), 'BDT'),
  ]) {
    assert.equal(unresolved.incomplete && unresolved.actualIncomplete && unresolved.requestedIncomplete, true);
    assert.equal(unresolved.lines[0].total, undefined);
    assert.equal(unresolved.gap, undefined);
    assert.equal(unresolved.remaining, undefined);
    assert.equal(unresolved.lines[0].line.unitCost, '0.01');
  }
});

test('overhead excludes indirect items and all rules have independent, explicit direct bases', () => {
  const result = calculateBudget(budget([
    line({ unitCost: '100' }),
    line({ id: 'other', category: 'Other', unitCost: '60' }),
    line({ id: 'support', indirect: true, unitCost: '80' }),
  ], '200', [
    rule('overhead', '20'), rule('tax', '5', ['Personnel', 'Other']),
    rule('contingency', '10'), rule('discount', '5', ['Other']),
  ]), 'BDT');
  assert.deepEqual(result.rules.map(r => [r.base, r.total]), [
    [10000n, 2000n], [16000n, 800n], [10000n, 1000n], [6000n, -300n],
  ]);
  assert.deepEqual(result.categories.map(c => c.total), [18000n, 6000n]);
  assert.equal(result.direct, 17500n);
  assert.equal(result.indirect, 10000n);
  assert.equal(result.total, 27500n);
  assert.equal(result.gap, 7500n);
});

test('only rules that include an unknown direct line have incomplete bases', () => {
  const result = calculateBudget(budget([
    line({ unitCost: '0.04' }), line({ id: 'other', category: 'Travel' }), line({ id: 'unpriced', indirect: true }),
  ], undefined, [rule('indirect', '12.5'), rule('other', '20', ['Travel'])]), 'BDT');
  assert.equal(result.incomplete, true);
  assert.deepEqual(result.rules.map(r => [r.incomplete, r.base, r.total]), [[false, 4n, 1n], [true, 0n, 0n]]);
});

test('combined discounts round once without subtracting more than the eligible subtotal', () => {
  const input = budget([
    line({ unitCost: '0.01' }),
    line({ id: 'excluded', category: 'Travel', unitCost: '2' }),
  ], undefined, [
    rule('discount', '50'),
    rule('discount', '50', ['Personnel'], { id: 'second' }),
  ]);
  const result = calculateBudget(input, 'BDT');
  assert.deepEqual(result.rules.map(r => [r.base, r.total]), [[1n, -1n], [1n, 0n]]);
  assert.equal(result.direct, 200n);
});

test('scenarios inherit only unspecified inputs, including explicit zero contingency', () => {
  const base = line({
    quantity: '2', unitCost: '100', duration: '3', durationUnit: 'months', actual: '50',
    low: { quantity: '1', unitCost: '90', frequency: undefined },
    high: { duration: '4', quantity: '3', frequency: '2' },
  });
  const input = budget([base], '1000', [rule('contingency', '10', ['Personnel'], { low: '0', high: '12.5' })]);
  const original = structuredClone(input);
  const values = (['low', 'base', 'high'] as const).map(s => calculateBudget(input, 'BDT', s));
  assert.deepEqual(values.map(b => b.total), [27000n, 66000n, 270000n]);
  assert.deepEqual(values.map(b => b.rules[0].rule.percent), ['0', '10', '12.5']);
  assert.deepEqual(values.map(b => b.actual), [5000n, 5000n, 5000n]);
  assert.equal(scenarioLine(base, 'low').duration, '3');
  assert.equal(scenarioLine(base, 'high').unitCost, '100');
  assert.deepEqual(input, original);
});

test('invalid numbers, negative values, missing duration units and overlapping overhead cannot enter a budget', () => {
  for (const invalid of ['NaN', 'Infinity', '-1', '2e2', '1,000', '0.001', '', ' ']) {
    assert.equal(lineSchema.safeParse({ ...line(), unitCost: invalid }).success, false);
  }
  assert.throws(() => line({ quantity: '0' }));
  assert.throws(() => line({ currency: 'JPY', unitCost: '0.01' }));
  assert.throws(() => line({ duration: '2' }));
  assert.throws(() => budget([line()], undefined, [rule('indirect', '10'), rule('overhead', '5')]));
  assert.throws(() => budget([line()], undefined, [rule('discount', '70'), rule('discount', '31', ['Personnel'], { id: 'extra' })]));
});
