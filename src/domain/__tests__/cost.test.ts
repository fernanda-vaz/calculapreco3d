import { describe, expect, it } from 'vitest';
import { computeCost } from '@/domain/cost';
import type { ResolvedParams } from '@/domain/types';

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

const topper = { printHours: 1.5, netWeightG: 35, colorSwaps: 3, postProcessMin: 15, extras: [] };

describe('computeCost', () => {
  it.each([
    ['Topper de bolo', 1.5, 35, 3, 15, 50, 15.85],
    ['Cubo infinito mini', 0.5, 8.8, 0, 2, 8.8, 2.79],
    ['Cubo infinito flat', 1, 11.8, 0, 2, 11.8, 3.84],
    ['Troféu tubarão', 5, 92, 6, 5, 122, 25.42],
  ] as const)('matches the spreadsheet for %s', (
    _name, printHours, netWeightG, colorSwaps, postProcessMin, totalFilamentG, totalCost,
  ) => {
    const cost = computeCost({ printHours, netWeightG, colorSwaps, postProcessMin, extras: [] }, spreadsheetParams);

    expect(Math.abs(cost.totalFilamentG - totalFilamentG)).toBeLessThan(0.01);
    expect(Math.abs(cost.totalCost - totalCost)).toBeLessThan(0.01);
    expect(cost.extrasCost).toBe(0);
  });

  it('returns the unrounded cost breakdown', () => {
    const cost = computeCost(topper, spreadsheetParams);

    expect(cost.filamentCost).toBeCloseTo(6, 8);
    expect(cost.energyCost).toBeCloseTo(0.42, 8);
    expect(cost.depreciationCost).toBeCloseTo(1.2747, 8);
    expect(cost.laborCost).toBeCloseTo(6.25, 8);
    expect(cost.directSubtotal).toBeCloseTo(13.9447, 8);
    expect(cost.printCost).toBeCloseTo(15.84625, 8);
    expect(cost.failureCost).toBeCloseTo(1.90155, 8);
  });

  it('adds two magnets at one real each after accounting for print failures', () => {
    const extras = [{ extraId: 'ima-neodimio', quantity: 2, unitCost: 1 }];
    const cost = computeCost({ ...topper, extras }, spreadsheetParams);

    expect(cost.extrasCost).toBe(2);
    expect(cost.printCost).toBeCloseTo(15.84625, 8);
    expect(Math.abs(cost.totalCost - 17.85)).toBeLessThan(0.01);
  });

  it('uses the piece-specific filament price when given', () => {
    const cost = computeCost({ ...topper, filamentPricePerKg: 100 }, spreadsheetParams);

    expect(cost.filamentCost).toBe(5);
  });
});
