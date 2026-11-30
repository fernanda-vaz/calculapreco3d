import { MIN_MARGIN } from './defaults';
import type { Channel, FeeTier } from './types';

type Profit = { profit: number; margin: number };
type PriceQuote = Profit & {
  status: 'available';
  price: number;
  exactPrice: number;
  tier: FeeTier;
  adjustedToFloor: boolean;
};

type PriceResult = PriceQuote | { status: 'unavailable' };

function ceilingCents(price: number): number {
  const cents = price * 100;
  // Remove floating-point noise around an integral cent before rounding upward.
  const nearestCent = Math.round(cents);
  return Math.abs(cents - nearestCent) <= Number.EPSILON * Math.abs(cents)
    ? nearestCent
    : Math.ceil(cents);
}

export function roundCommercialPrice(price: number): number {
  const cents = ceilingCents(price);
  return (Math.ceil((cents - 90) / 100) * 100 + 90) / 100;
}

function calculateProfit(price: number, cost: number, tier: FeeTier, taxRate: number): Profit {
  const profit = price * (1 - tier.commission - taxRate) - tier.fixedFee - cost;
  return { profit, margin: profit / price };
}

function quoteForMargin(cost: number, channel: Channel, margin: number, taxRate: number): PriceResult {
  let best: PriceQuote | undefined;
  for (const tier of channel.tiers) {
    const denominator = 1 - (tier.commission + taxRate + margin);
    if (denominator <= Number.EPSILON) continue;

    const formulaPrice = (cost + tier.fixedFee) / denominator;
    const exactPrice = Math.max(formulaPrice, tier.minPrice);
    const price = roundCommercialPrice(exactPrice);
    if (!Number.isFinite(price) || (tier.maxPrice !== null && price > tier.maxPrice)) continue;

    if (!best || price < best.price || (price === best.price && exactPrice < best.exactPrice)) {
      best = {
        status: 'available',
        price,
        exactPrice,
        tier,
        adjustedToFloor: formulaPrice < tier.minPrice,
        ...calculateProfit(price, cost, tier, taxRate),
      };
    }
  }

  return best ?? { status: 'unavailable' };
}

export function priceForChannel(cost: number, channel: Channel, margin: number, taxRate: number) {
  const minimum = quoteForMargin(cost, channel, MIN_MARGIN, taxRate);
  const indicated = margin > MIN_MARGIN && margin < 1
    ? quoteForMargin(cost, channel, margin, taxRate)
    : { status: 'invalid-margin' as const };

  return { minimum, indicated };
}

export function profitAt(price: number, cost: number, channel: Channel, taxRate: number) {
  if (!Number.isFinite(price) || price <= 0) return { status: 'unavailable' as const };

  const tier = channel.tiers.find(({ minPrice, maxPrice }) =>
    price >= minPrice && (maxPrice === null || price <= maxPrice),
  );
  if (!tier) return { status: 'unavailable' as const };

  const result = calculateProfit(price, cost, tier, taxRate);
  return {
    status: 'available' as const,
    price,
    tier,
    ...result,
    isLoss: result.profit < 0,
    belowMinimumMargin: result.margin < MIN_MARGIN,
  };
}
