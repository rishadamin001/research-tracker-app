import type { BudgetLine, Currency, ResearchBudget, Scenario } from './budget-model';

const scale = (currency: Currency) => currency === 'JPY' ? 1n : 100n;
const grouping = new Intl.NumberFormat('en-US', { useGrouping: true });

export function decimal(value: bigint, currency: Currency): string {
  if (currency === 'JPY') return String(value);
  const magnitude = value < 0n ? -value : value;
  return (value < 0n ? '-' : '') + String(magnitude / 100n) + '.' + String(magnitude % 100n).padStart(2, '0');
}

export function money(value: bigint, currency: Currency): string {
  const [whole, fraction] = decimal(value < 0n ? -value : value, currency).split('.');
  return (value < 0n ? '-' : '') + currency + ' ' + grouping.format(BigInt(whole)) + (fraction ? '.' + fraction : '');
}

function round(numerator: bigint, divisor: bigint) {
  return (numerator + divisor / 2n) / divisor;
}

// Multiply the original decimal factors as fractions, including any recorded FX rate.
// Round half up only when a completed amount must be reported in whole minor units.
function product(units: bigint, value: string, factors: (string | undefined)[] = []): bigint {
  let numerator = units;
  let divisor = 1n;
  for (const [index, field] of [value, ...factors].entries()) {
    if (index && field === undefined) continue;
    if (typeof field !== 'string' || !/^\d{1,13}(?:\.\d{1,10})?$/.test(field)) throw Error('Use a nonnegative decimal amount.');
    const [whole, fraction = ''] = field.split('.');
    const coefficient = BigInt(whole + fraction);
    if (index && !coefficient) throw Error('Dimensions and exchange rates must be positive.');
    numerator *= coefficient;
    divisor *= 10n ** BigInt(fraction.length);
  }
  return round(numerator, divisor);
}

export function scenarioLine(line: BudgetLine, scenario: Scenario = 'base'): BudgetLine {
  const override = scenario === 'base' ? undefined : line[scenario];
  if (!override) return line;
  return { ...line, ...Object.fromEntries(Object.entries(override).filter(([, value]) => value !== undefined)) };
}

type Category = { name: string; total: bigint; incomplete: boolean };

export function calculateBudget(budget: ResearchBudget, currency: Currency, scenario: Scenario = 'base') {
  const units = scale(currency);
  const categories = new Map<string, Category>();
  let direct = 0n, indirect = 0n, actual = 0n, requested = 0n;
  let actualIncomplete = !budget.lines.length, requestedIncomplete = !budget.lines.length;

  const lines = budget.lines.map(original => {
    const line = scenarioLine(original, scenario);
    const rate = line.rate?.from === line.currency && line.rate.to === currency ? line.rate.value : undefined;
    const foreign = line.currency !== currency;
    function convert(amount?: string, ...dimensions: (string | undefined)[]) {
      if (amount === undefined || (foreign && rate === undefined)) return;
      return product(units, amount, [...dimensions, foreign ? rate : undefined]);
    }
    const total = convert(line.unitCost, line.quantity, line.duration, line.frequency);
    // Actual and requested amounts apply to the whole line, not to each unit.
    const spent = convert(line.actual);
    const asked = convert(line.requested);
    if (spent === undefined) actualIncomplete = true;
    else actual += spent;
    if (asked === undefined) requestedIncomplete = true;
    else requested += asked;

    const category = categories.get(line.category) ?? { name: line.category, total: 0n, incomplete: false };
    if (total === undefined) category.incomplete = true;
    else {
      category.total += total;
      if (line.indirect) indirect += total;
      else direct += total;
    }
    categories.set(category.name, category);
    return { line, total, actual: spent, requested: asked };
  });

  // Each percentage has an independent base of eligible direct lines. Never compound
  // another adjustment or charge overhead on a manually entered indirect expense.
  const percentScale = 10_000n; // Up to four decimal places in a percentage.
  const denominator = 100n * percentScale;
  let discountRemainder = 0n;
  const rules = budget.rules.map(original => {
    const rule = scenario === 'base' ? original : { ...original, percent: original[scenario] ?? original.percent };
    const included = new Set(rule.categories);
    let base = 0n, incomplete = false;
    for (const { line, total } of lines) {
      if (line.indirect || !included.has(line.category)) continue;
      if (total === undefined) incomplete = true;
      else base += total;
    }
    // Carry fractions of a minor unit between discounts so their sum is rounded once.
    // Otherwise two 50% discounts could subtract two cents from a one-cent cost.
    const discount = rule.kind === 'discount';
    const numerator = base * product(percentScale, rule.percent) + (discount ? discountRemainder : 0n);
    const adjustment = round(numerator, denominator);
    if (discount) discountRemainder = numerator - adjustment * denominator;
    const total = discount ? -adjustment : adjustment;
    if (rule.kind === 'indirect' || rule.kind === 'overhead') indirect += total;
    else direct += total;
    return { rule, base, total, incomplete };
  });

  const total = direct + indirect;
  const incomplete = lines.some(entry => entry.total === undefined);
  const available = budget.available === undefined ? undefined : product(units, budget.available);
  const remaining = available === undefined || actualIncomplete ? undefined : available - actual;
  const gap = available === undefined || incomplete ? undefined : total - available;
  return {
    lines, categories: [...categories.values()], rules, total, incomplete, direct, indirect,
    actual, requested, available, remaining, gap, actualIncomplete, requestedIncomplete,
  };
}
