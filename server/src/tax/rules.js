/**
 * Income-tax rules by assessment year (India, individual taxpayers).
 *
 * Slabs are [cumulativeUpperBound, rate] pairs. AY 2026-27 reflects the
 * Finance Act 2025 revised new-regime slabs.
 *
 * NOTE: this is an estimator. It covers salary, house property, business,
 * other sources and short-term capital gains taxed at slab rates. It does not
 * model long-term capital-gains special rates, presumptive taxation, AMT or
 * carried-forward losses. Always verify with a professional before filing.
 */

export const AY_ORDER = ['2023-24', '2024-25', '2025-26', '2026-27'];

const OLD_BASE = [
  [250000, 0],
  [500000, 0.05],
  [1000000, 0.2],
  [Infinity, 0.3],
];

export const RULES = {
  '2023-24': {
    label: 'AY 2023-24 (FY 2022-23)',
    old: {
      slabs: OLD_BASE,
      standardDeduction: 50000,
      rebate: { limit: 500000, max: 12500 },
      allowsChapterVIA: true,
    },
    new: {
      slabs: [
        [250000, 0],
        [500000, 0.05],
        [750000, 0.1],
        [1000000, 0.15],
        [1250000, 0.2],
        [1500000, 0.25],
        [Infinity, 0.3],
      ],
      standardDeduction: 50000,
      rebate: { limit: 500000, max: 12500 },
      allowsChapterVIA: false,
    },
  },

  '2024-25': {
    label: 'AY 2024-25 (FY 2023-24)',
    old: {
      slabs: OLD_BASE,
      standardDeduction: 50000,
      rebate: { limit: 500000, max: 12500 },
      allowsChapterVIA: true,
    },
    new: {
      slabs: [
        [300000, 0],
        [600000, 0.05],
        [900000, 0.1],
        [1200000, 0.15],
        [1500000, 0.2],
        [Infinity, 0.3],
      ],
      standardDeduction: 50000,
      rebate: { limit: 700000, max: 25000 },
      allowsChapterVIA: false,
    },
  },

  '2025-26': {
    label: 'AY 2025-26 (FY 2024-25)',
    old: {
      slabs: OLD_BASE,
      standardDeduction: 50000,
      rebate: { limit: 500000, max: 12500 },
      allowsChapterVIA: true,
    },
    new: {
      slabs: [
        [300000, 0],
        [600000, 0.05],
        [900000, 0.1],
        [1200000, 0.15],
        [1500000, 0.2],
        [Infinity, 0.3],
      ],
      standardDeduction: 75000,
      rebate: { limit: 700000, max: 25000 },
      allowsChapterVIA: false,
    },
  },

  '2026-27': {
    label: 'AY 2026-27 (FY 2025-26)',
    old: {
      slabs: OLD_BASE,
      standardDeduction: 50000,
      rebate: { limit: 500000, max: 12500 },
      allowsChapterVIA: true,
    },
    new: {
      slabs: [
        [400000, 0],
        [800000, 0.05],
        [1200000, 0.1],
        [1600000, 0.15],
        [2000000, 0.2],
        [2400000, 0.25],
        [Infinity, 0.3],
      ],
      standardDeduction: 75000,
      rebate: { limit: 1200000, max: 60000 },
      allowsChapterVIA: false,
    },
  },
};

/** Old-regime basic exemption depends on age. */
export function oldSlabsForAge(age) {
  const a = Number(age) || 0;
  if (a >= 80) {
    return [
      [500000, 0],
      [1000000, 0.2],
      [Infinity, 0.3],
    ];
  }
  if (a >= 60) {
    return [
      [300000, 0],
      [500000, 0.05],
      [1000000, 0.2],
      [Infinity, 0.3],
    ];
  }
  return OLD_BASE;
}

/** Statutory caps for common Chapter VI-A deductions. */
export const DEDUCTION_CAPS = {
  '80c': 150000,
  '80d': 25000,
  '80tta': 10000,
  '80g': Infinity,
  other: Infinity,
};
