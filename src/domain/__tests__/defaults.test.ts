import { describe, expect, it } from 'vitest';
import { DEFAULT_CHANNELS, DEFAULT_MARGIN, DEFAULT_PARAMS, MIN_MARGIN } from '@/domain/defaults';
import { ENERGY_TARIFFS } from '@/domain/energyTariffs';
import { EXTRAS } from '@/domain/extras';
import { PRINTERS } from '@/domain/printers';
import { resolveParams } from '@/domain/resolveParams';

describe('domain defaults', () => {
  it('uses the initial rates from the plan', () => {
    expect(DEFAULT_PARAMS.failureRate).toBe(0.05);
    expect(DEFAULT_PARAMS.defaultTaxRate).toBe(0);
    expect(DEFAULT_MARGIN).toBe(0.3);
    expect(MIN_MARGIN).toBe(0.1);
  });

  it.each(DEFAULT_CHANNELS)('covers every cent with ordered tiers for $name', ({ tiers }) => {
    expect(tiers[0].minPrice).toBe(0);
    expect(tiers.at(-1)?.maxPrice).toBeNull();
    for (let index = 0; index < tiers.length - 1; index++) {
      const { minPrice, maxPrice } = tiers[index];
      expect(maxPrice).not.toBeNull();
      expect(maxPrice).toBeGreaterThanOrEqual(minPrice);
      expect(Math.round(tiers[index + 1].minPrice * 100) - Math.round(maxPrice! * 100)).toBe(1);
    }
  });

  it('uses the documented marketplace charges', () => {
    expect(DEFAULT_CHANNELS.map(({ id, tiers }) => [
      id,
      tiers.map(({ commission, fixedFee }) => [commission, fixedFee]),
    ])).toEqual([
      ['mercado-livre-classico', [5.65, 6.85, 8.15, 12.95, 14.95, 16.95, 19.05, 21.65].map((fee) => [0.12, fee])],
      ['mercado-livre-premium', [5.65, 6.85, 8.15, 12.95, 14.95, 16.95, 19.05, 21.65].map((fee) => [0.17, fee])],
      ['shopee', [[0.2, 4.5], [0.14, 16], [0.14, 20], [0.14, 26]]],
      ['tiktok-shop', [[0.1, 4], [0.06, 6]]],
      ['feira-livre', [[0, 0]]],
      ['venda-direta', [[0, 0]]],
    ]);
  });

  it('defines unique printers with a positive power rating, basis and source', () => {
    expect(PRINTERS).toHaveLength(20);
    expect(new Set(PRINTERS.map(({ id }) => id)).size).toBe(PRINTERS.length);
    for (const printer of PRINTERS) {
      expect(printer.avgPowerW).toBeGreaterThan(0);
      expect(['fabricante', 'terceiros', 'estimativa']).toContain(printer.basis);
      expect(printer.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it('covers all 27 Brazilian UFs exactly once', () => {
    expect(ENERGY_TARIFFS.map(({ uf }) => uf).sort()).toEqual(
      'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' '),
    );
  });

  it('defines unique catalog entries across the four extra groups', () => {
    expect(EXTRAS).toHaveLength(25);
    expect(new Set(EXTRAS.map(({ id }) => id)).size).toBe(EXTRAS.length);
    expect(new Set(EXTRAS.map(({ group }) => group))).toEqual(
      new Set(['embalagem', 'ferragens', 'adesivos', 'acabamento']),
    );
  });
});

describe('resolveParams', () => {
  const completeParams = {
    ...DEFAULT_PARAMS,
    energyPricePerKwh: 0.8,
    printerId: 'outra',
    customPowerW: 350,
    printerCost: 4249,
    printerLifeHours: 5000,
    filamentPricePerKg: 120,
    purgePerColorSwapG: 0,
    laborRatePerHour: 25,
  };

  it('lists all required parameters left blank', () => {
    expect(resolveParams(DEFAULT_PARAMS, PRINTERS)).toEqual([
      'energyPricePerKwh',
      'printerId',
      'printerCost',
      'printerLifeHours',
      'filamentPricePerKg',
      'purgePerColorSwapG',
      'laborRatePerHour',
    ]);
  });

  it('resolves a custom printer and accepts zero purge', () => {
    expect(resolveParams(completeParams, PRINTERS)).toEqual({
      energyPricePerKwh: 0.8,
      printerPowerW: 350,
      printerCost: 4249,
      printerLifeHours: 5000,
      filamentPricePerKg: 120,
      purgePerColorSwapG: 0,
      laborRatePerHour: 25,
      failureRate: 0.05,
    });
  });

  it('takes power from the selected catalog printer', () => {
    expect(resolveParams({ ...completeParams, printerId: 'bambu-a1-mini' }, PRINTERS))
      .toMatchObject({ printerPowerW: 80 });
  });

  it('flags unknown printers and invalid required values', () => {
    expect(resolveParams({ ...completeParams, printerId: 'unknown' }, PRINTERS)).toEqual(['printerId']);
    expect(resolveParams({ ...completeParams, customPowerW: 0, printerLifeHours: 0 }, PRINTERS))
      .toEqual(['customPowerW', 'printerLifeHours']);
  });
});
