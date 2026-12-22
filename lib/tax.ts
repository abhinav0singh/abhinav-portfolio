/**
 * New Regime tax, FY 2026-27, mirrored from TaxSaathi's calculator.js.
 * Everything is in lakh of *taxable* income (after the standard deduction).
 */
const CESS = 0.04;
const SLABS: [number, number, number][] = [
  [0, 4, 0], [4, 8, 0.05], [8, 12, 0.1], [12, 16, 0.15], [16, 20, 0.2], [20, 24, 0.25], [24, Infinity, 0.3],
];
/** Surcharge on the tax itself, above each of these incomes. */
const SURCHARGE: [number, number][] = [[50, 0.1], [100, 0.15], [200, 0.25]];

/** Slab tax after the rebate and its marginal relief, before surcharge and cess. */
function baseTax(lakh: number) {
  if (lakh <= 12) return 0;
  const slabTax = SLABS.reduce((sum, [from, to, rate]) => sum + Math.max(0, Math.min(lakh, to) - from) * rate, 0);
  return Math.min(slabTax, lakh - 12);
}

/** Full tax. Relief at each surcharge step stops it rising by more than the income added. */
export function taxLakh(lakh: number) {
  let tax = baseTax(lakh);
  let lowerRate = 0;
  for (const [threshold, rate] of SURCHARGE) {
    if (lakh <= threshold) break;
    tax = Math.min(baseTax(lakh) * (1 + rate), baseTax(threshold) * (1 + lowerRate) + lakh - threshold);
    lowerRate = rate;
  }
  return tax * (1 + CESS);
}

/** Stretches of income where relief hands almost every extra rupee to tax. */
export const WALLS = [
  { name: "₹12L", start: 12, end: 12 + 0.6 / 0.85, why: "the rebate ends" },
  ...SURCHARGE.map(([start, rate], i) => {
    const lowerRate = i ? SURCHARGE[i - 1][1] : 0;
    return {
      name: start >= 100 ? `₹${start / 100}Cr` : `₹${start}L`,
      start,
      end: start + (baseTax(start) * (rate - lowerRate)) / (1 - 0.3 * (1 + rate)),
      why: `surcharge rises to ${rate * 100}%`,
    };
  }),
];
export const wallAt = (lakh: number) => WALLS.find((w) => lakh > w.start && lakh <= w.end);

/** Extra tax, in rupees, on the next ₹1,000 of income. */
export const nextThousandCosts = (lakh: number) => Math.round((taxLakh(lakh + 0.01) - taxLakh(lakh)) * 100000);

export const rupees = (lakh: number) => `₹${Math.round(lakh * 100000).toLocaleString("en-IN")}`;

/**
 * The charts squeeze ₹0 – ₹2.3Cr onto one axis, giving the narrow walls room to be seen.
 * Each pair is [income in lakh, position 0..1].
 */
const AXIS: [number, number][] = [
  [0, 0], [12, 0.17], [WALLS[0].end, 0.23], [50, 0.4], [WALLS[1].end, 0.46], [100, 0.61], [WALLS[2].end, 0.67], [200, 0.84], [WALLS[3].end, 0.9], [230, 1],
];
const convert = (v: number, from: 0 | 1, to: 0 | 1) => {
  const i = Math.max(1, AXIS.findIndex((p) => v <= p[from]));
  const [a, b] = [AXIS[i - 1], AXIS[i]];
  return a[to] + ((v - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
};
export const incomeAt = (position: number) => convert(Math.min(1, Math.max(0, position)), 1, 0);
export const positionOf = (lakh: number) => convert(Math.min(230, Math.max(0, lakh)), 0, 1);
