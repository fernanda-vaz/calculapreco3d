import type { FeeTier } from './types';

function toCents(price: number): number | null {
  const scaled = price * 100;
  const cents = Math.round(scaled);
  return Number.isSafeInteger(cents) && Math.abs(scaled - cents) <= Number.EPSILON * Math.abs(scaled)
    ? cents
    : null;
}

export function areFeeTiersContinuous(tiers: readonly FeeTier[]): boolean {
  let expectedMin: number | null = 0;
  for (const { minPrice, maxPrice } of tiers) {
    const min = toCents(minPrice);
    if (expectedMin === null || min !== expectedMin) return false;

    if (maxPrice === null) {
      expectedMin = null;
      continue;
    }

    const max = toCents(maxPrice);
    if (max === null || max < expectedMin) return false;
    expectedMin = max + 1;
  }

  return expectedMin === null;
}
