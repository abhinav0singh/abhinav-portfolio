/**
 * New Regime tax, FY 2026-27, mirrored from TaxSaathi's calculator.js.
 * Everything is in lakh of *taxable* income (after the standard deduction).
 * Surcharge (above ₹50L) is out of range for these visuals, so it is left out.
 */
export const MAX_LAKH = 24;
export const WALL_LAKH = 12;
/** Marginal relief stops binding where 0.6 + 0.15(t - 12) = t - 12. */
export const WALL_END_LAKH = 12 + 0.6 / 0.85; // ≈ 12.706

const CESS = 0.04;
const SLABS: [number, number, number][] = [
  [0, 4, 0], [4, 8, 0.05], [8, 12, 0.1], [12, 16, 0.15], [16, 20, 0.2], [20, 24, 0.25], [24, Infinity, 0.3],
];

const slabTax = (lakh: number) =>
  SLABS.reduce((sum, [from, to, rate]) => sum + Math.max(0, Math.min(lakh, to) - from) * rate, 0);

/** Zero up to ₹12L, then capped at the amount above ₹12L (Section 87A marginal relief), plus 4% cess. */
export function taxLakh(lakh: number) {
  if (lakh <= WALL_LAKH) return 0;
  return Math.min(slabTax(lakh), lakh - WALL_LAKH) * (1 + CESS);
}

export type TaxZone = "free" | "wall" | "past";
export const taxZone = (lakh: number): TaxZone =>
  lakh <= WALL_LAKH ? "free" : lakh <= WALL_END_LAKH ? "wall" : "past";

/** Extra tax, in rupees, on the next ₹1,000 of income. */
export const nextThousandCosts = (lakh: number) =>
  Math.round((taxLakh(lakh + 0.01) - taxLakh(lakh)) * 100000);

export const rupees = (lakh: number) => `₹${Math.round(lakh * 100000).toLocaleString("en-IN")}`;
