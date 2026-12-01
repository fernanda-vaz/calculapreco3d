import { describe, expect, it } from 'vitest';
import { computeCost } from '@/domain/cost';
import { DEFAULT_CHANNELS } from '@/domain/defaults';
import { priceForChannel, profitAt, roundCommercialPrice } from '@/domain/pricing';
import type { Channel, ResolvedParams } from '@/domain/types';

const spreadsheetParams: ResolvedParams = {
  energyPricePerKwh: 0.8,
  printerPowerW: 350,
  printerCost: 4249,
  printerLifeHours: 5000,
  filamentPricePerKg: 120,
  purgePerColorSwapG: 5,
  laborRatePerHour: 25,
  failureRate: 0.12,
};

const mercadoLivre: Channel = {
  id: 'spreadsheet-mercado-livre',
  name: 'Mercado Livre Clássico',
  kind: 'marketplace',
  enabled: true,
  tiers: [
    { id: 'below-79', minPrice: 0, maxPrice: 78.99, commission: 0.12, fixedFee: 6 },
    { id: 'from-79', minPrice: 79, maxPrice: null, commission: 0.12, fixedFee: 0 },
  ],
};

const shopee: Channel = {
  ...mercadoLivre,
  id: 'spreadsheet-shopee',
  name: 'Shopee',
  tiers: [
    { id: 'below-80', minPrice: 0, maxPrice: 79.99, commission: 0.2, fixedFee: 4 },
    { id: 'from-80', minPrice: 80, maxPrice: 99.99, commission: 0.14, fixedFee: 16 },
  ],
};

const topper = { printHours: 1.5, netWeightG: 35, colorSwaps: 3, postProcessMin: 15, extras: [] };

describe('roundCommercialPrice', () => {
  it.each([
    [37.67, 37.9], [28.01, 28.9], [15.14, 15.9], [16.97, 17.9],
    [54.18, 54.9], [79, 79.9], [37.9, 37.9], [37.95, 38.9],
    [37.901, 38.9], [37.9 + 0.1 + 0.9, 38.9],
  ])('rounds %s up to %s', (price, expected) => {
    expect(roundCommercialPrice(price)).toBe(expected);
  });
});

describe('priceForChannel', () => {
  it.each([
    ['Topper de bolo', 1.5, 35, 3, 15, 37.67, 11.3],
    ['Cubo infinito mini', 0.5, 8.8, 0, 2, 15.15, 4.55],
    ['Cubo infinito flat', 1, 11.8, 0, 2, 16.97, 5.09],
    ['Troféu tubarão', 5, 92, 6, 5, 54.18, 16.25],
  ] as const)('matches the exact spreadsheet price and profit for %s', (
    _name, printHours, netWeightG, colorSwaps, postProcessMin, expectedPrice, expectedProfit,
  ) => {
    const { totalCost } = computeCost({ printHours, netWeightG, colorSwaps, postProcessMin, extras: [] }, spreadsheetParams);
    const { indicated } = priceForChannel(totalCost, mercadoLivre, 0.3, 0);
    expect(indicated.status).toBe('available');
    if (indicated.status !== 'available') return;

    expect(Math.abs(indicated.exactPrice - expectedPrice)).toBeLessThan(0.01);
    const exact = profitAt(indicated.exactPrice, totalCost, mercadoLivre, 0);
    expect(exact.status).toBe('available');
    if (exact.status === 'available') {
      expect(Math.abs(exact.profit - expectedProfit)).toBeLessThan(0.01);
    }
    expect(indicated.profit).toBeCloseTo(indicated.price * 0.88 - 6 - totalCost, 8);
    expect(indicated.margin).toBeCloseTo(indicated.profit / indicated.price, 8);
  });

  it('calculates the reference minimum and the prices with extra materials', () => {
    const { totalCost } = computeCost(topper, spreadsheetParams);
    const { minimum } = priceForChannel(totalCost, mercadoLivre, 0.3, 0);
    expect(minimum).toMatchObject({ status: 'available', price: 28.9 });
    if (minimum.status === 'available') expect(minimum.exactPrice).toBeCloseTo(28.01, 2);

    const withMagnets = computeCost({
      ...topper, extras: [{ extraId: 'ima-neodimio', quantity: 2, unitCost: 1 }],
    }, spreadsheetParams);
    const { minimum: extraMinimum, indicated } = priceForChannel(withMagnets.totalCost, mercadoLivre, 0.3, 0);
    expect(extraMinimum).toMatchObject({ status: 'available', price: 30.9 });
    expect(indicated).toMatchObject({ status: 'available', price: 41.9 });
    if (extraMinimum.status === 'available') expect(extraMinimum.exactPrice).toBeCloseTo(30.57, 2);
    if (indicated.status === 'available') expect(indicated.exactPrice).toBeCloseTo(41.11, 2);
  });

  it('raises a quote to the tier floor before commercial rounding', () => {
    const { minimum, indicated } = priceForChannel(43.5, mercadoLivre, 0.3, 0);
    expect(minimum).toMatchObject({ tier: { id: 'below-79' } });
    expect(indicated).toMatchObject({
      status: 'available', price: 79.9, exactPrice: 79, adjustedToFloor: true, tier: { id: 'from-79' },
    });
    if (indicated.status === 'available') {
      expect(indicated.margin).toBeCloseTo(0.88 - 43.5 / 79.9, 8);
    }
  });

  it('selects the cheapest of two valid quotes', () => {
    const { totalCost } = computeCost({
      printHours: 5, netWeightG: 92, colorSwaps: 6, postProcessMin: 5, extras: [],
    }, spreadsheetParams);
    const { indicated } = priceForChannel(totalCost, shopee, 0.3, 0);
    expect(indicated).toMatchObject({ status: 'available', price: 58.9, tier: { id: 'below-80' } });
    if (indicated.status === 'available') expect(indicated.exactPrice).toBeCloseTo(58.85, 2);
  });

  it('discards a tier when rounding moves its price above the ceiling', () => {
    const firstTierFormulaPrice = 78.95;
    const cost = firstTierFormulaPrice * 0.58 - 6;
    expect(priceForChannel(cost, mercadoLivre, 0.3, 0).indicated).toMatchObject({
      status: 'available', price: 79.9, tier: { id: 'from-79' },
    });
  });

  it('uses the default channel fees from November 2026', () => {
    const { totalCost } = computeCost(topper, spreadsheetParams);
    const channel = DEFAULT_CHANNELS.find(({ id }) => id === 'mercado-livre-classico')!;
    const { minimum, indicated } = priceForChannel(totalCost, channel, 0.3, 0);
    expect(minimum).toMatchObject({ status: 'available', price: 29.9 });
    expect(indicated).toMatchObject({ status: 'available', price: 39.9 });
    if (minimum.status === 'available') expect(minimum.exactPrice).toBeCloseTo(29.1, 2);
    if (indicated.status === 'available') expect(indicated.exactPrice).toBeCloseTo(39.13, 2);
  });

  it('reports a channel with no viable tier at the desired margin', () => {
    const { minimum, indicated } = priceForChannel(20, mercadoLivre, 0.8, 0.08);
    expect(minimum.status).toBe('available');
    expect(indicated).toEqual({ status: 'unavailable' });
  });

  it.each([0.1, 0.05, 1, NaN])('keeps the minimum when the desired margin %s is invalid', (margin) => {
    const { minimum, indicated } = priceForChannel(20, mercadoLivre, margin, 0);
    expect(minimum.status).toBe('available');
    expect(indicated).toEqual({ status: 'invalid-margin' });
  });
});

describe('profitAt', () => {
  it('uses the supplied price, its tier and the sales tax', () => {
    const result = profitAt(79.03, 40, mercadoLivre, 0.05);
    expect(result).toMatchObject({ status: 'available', price: 79.03, tier: { id: 'from-79' } });
    if (result.status === 'available') {
      expect(result.profit).toBeCloseTo(25.5949, 8);
      expect(result.margin).toBeCloseTo(25.5949 / 79.03, 8);
    }
  });

  it('identifies losses and positive margins below the minimum', () => {
    expect(profitAt(10, 20, mercadoLivre, 0)).toMatchObject({ isLoss: true, belowMinimumMargin: true });
    expect(profitAt(30, 20, mercadoLivre, 0)).toMatchObject({ isLoss: false, belowMinimumMargin: true });
  });

  it('reports unavailable prices that have no corresponding tier', () => {
    expect(profitAt(100, 20, shopee, 0)).toEqual({ status: 'unavailable' });
    expect(profitAt(0, 20, shopee, 0)).toEqual({ status: 'unavailable' });
  });
});
