import { RULES, AY_ORDER, oldSlabsForAge, DEDUCTION_CAPS } from './rules.js';

const round = (n) => Math.round(Number(n) || 0);
const num = (n) => {
  const v = Number(n);
  return Number.isFinite(v) ? v : 0;
};

/** Progressive tax on `income` using [upperBound, rate] slabs. */
export function slabTax(income, slabs) {
  let tax = 0;
  let previous = 0;
  for (const [upper, rate] of slabs) {
    if (income <= previous) break;
    const slice = Math.min(income, upper) - previous;
    if (slice > 0) tax += slice * rate;
    previous = upper;
    if (income <= upper) break;
  }
  return tax;
}

/** Per-slab working, for the UI breakdown table. */
function slabBreakdown(income, slabs) {
  const rows = [];
  let previous = 0;
  for (const [upper, rate] of slabs) {
    if (income <= previous) break;
    const slice = Math.min(income, upper) - previous;
    if (slice > 0) {
      rows.push({
        from: previous,
        to: upper === Infinity ? null : upper,
        rate: rate * 100,
        taxable_amount: round(slice),
        tax: round(slice * rate),
      });
    }
    previous = upper;
    if (income <= upper) break;
  }
  return rows;
}

function surchargeRate(income, regime) {
  if (income > 50000000) return regime === 'new' ? 0.25 : 0.37;
  if (income > 20000000) return 0.25;
  if (income > 10000000) return 0.15;
  if (income > 5000000) return 0.1;
  return 0;
}

function surchargeThreshold(income) {
  if (income > 50000000) return 50000000;
  if (income > 20000000) return 20000000;
  if (income > 10000000) return 10000000;
  if (income > 5000000) return 5000000;
  return 0;
}

function chapterVIADeductions(input) {
  const capped = (key, field) =>
    Math.min(Math.max(0, num(input[field])), DEDUCTION_CAPS[key]);
  return (
    capped('80c', 'deduction_80c') +
    capped('80d', 'deduction_80d') +
    capped('80tta', 'deduction_80tta') +
    capped('80g', 'deduction_80g') +
    Math.max(0, num(input.other_deductions))
  );
}

function computeRegime(regime, input, ayRules, age) {
  const rule = ayRules[regime];
  const slabs = regime === 'old' ? oldSlabsForAge(age) : rule.slabs;

  const salary = Math.max(0, num(input.salary_income));
  const grossIncome =
    salary +
    num(input.other_income) +
    num(input.house_property_income) +
    num(input.business_income) +
    num(input.short_term_capital_gains);

  const standardDeduction = salary > 0 ? rule.standardDeduction : 0;
  const deductions = rule.allowsChapterVIA ? chapterVIADeductions(input) : 0;

  const taxableIncome = Math.max(0, grossIncome - standardDeduction - deductions);

  const taxBeforeRebate = round(slabTax(taxableIncome, slabs));

  // Section 87A rebate
  const rebate =
    taxableIncome <= rule.rebate.limit
      ? Math.min(taxBeforeRebate, rule.rebate.max)
      : 0;

  const taxAfterRebate = Math.max(0, taxBeforeRebate - rebate);

  // Surcharge, with marginal relief at each threshold
  const rate = surchargeRate(taxableIncome, regime);
  let surcharge = 0;
  if (rate > 0) {
    surcharge = round(taxAfterRebate * rate);
    const threshold = surchargeThreshold(taxableIncome);
    const taxAtThreshold = round(slabTax(threshold, slabs));
    const maxPayable = taxAtThreshold + (taxableIncome - threshold);
    if (taxAfterRebate + surcharge > maxPayable) {
      surcharge = Math.max(0, maxPayable - taxAfterRebate);
    }
  }

  // Health & education cess
  const cess = round((taxAfterRebate + surcharge) * 0.04);

  const totalTax = taxAfterRebate + surcharge + cess;

  return {
    regime,
    gross_total_income: round(grossIncome),
    standard_deduction: round(standardDeduction),
    deductions: round(deductions),
    taxable_income: round(taxableIncome),
    tax_before_rebate: taxBeforeRebate,
    rebate_87a: rebate,
    tax_after_rebate: taxAfterRebate,
    surcharge_rate_percent: round(rate * 100),
    surcharge,
    cess,
    total_tax: totalTax,
    slab_breakdown: slabBreakdown(taxableIncome, slabs),
  };
}

/**
 * Compute tax under both regimes and compare.
 * Throws an Error with .status = 400 for an unsupported assessment year.
 */
export function computeTax(input = {}) {
  const ay = String(input.assessment_year || '');
  const ayRules = RULES[ay];
  if (!ayRules) {
    const err = new Error(
      `Unsupported assessment year "${ay}". Supported: ${AY_ORDER.join(', ')}`
    );
    err.status = 400;
    throw err;
  }

  const age = num(input.age) || 30;
  const oldRegime = computeRegime('old', input, ayRules, age);
  const newRegime = computeRegime('new', input, ayRules, age);

  const recommended = newRegime.total_tax <= oldRegime.total_tax ? 'new' : 'old';
  const best = recommended === 'new' ? newRegime : oldRegime;

  const taxesPaid = Math.max(0, num(input.tds)) + Math.max(0, num(input.advance_tax));

  return {
    assessment_year: ay,
    label: ayRules.label,
    old_regime: oldRegime,
    new_regime: newRegime,
    recommended_regime: recommended,
    savings: Math.abs(oldRegime.total_tax - newRegime.total_tax),
    taxes_paid: round(taxesPaid),
    balance_payable: round(best.total_tax - taxesPaid),
    disclaimer:
      'Estimator only. Covers salary, house property, business, other sources and short-term capital gains at slab rates; excludes long-term capital-gain special rates, presumptive taxation and AMT. Verify with a tax professional before filing.',
  };
}

export { AY_ORDER, RULES };
