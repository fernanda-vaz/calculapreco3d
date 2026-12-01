import { describe, expect, it } from 'vitest';
import { draftFromPiece, evaluatePiece } from '../calculator';
import { CHANNEL_FEES_REFERENCE_DATE, DEFAULT_CHANNELS, DEFAULT_PARAMS } from '../defaults';
import { formatDecimal, formatIsoDate, formatLongDate } from '../format';
import { PRINTERS } from '../printers';
import { buildPriceReport, isSavedPieceCurrent } from '../report';
import type { Params, Piece } from '../types';

// Spreadsheet parameters of section 4.6.
const params: Params = {
  ...DEFAULT_PARAMS,
  printerId: 'outra',
  customPowerW: 350,
  energyPricePerKwh: 0.8,
  printerCost: 4249,
  printerLifeHours: 5000,
  filamentPricePerKg: 120,
  purgePerColorSwapG: 5,
  laborRatePerHour: 25,
  failureRate: 0.12,
};

const topper: Piece = {
  id: 'topper',
  name: 'Topper de bolo',
  printHours: 1.5,
  netWeightG: 35,
  colorSwaps: 3,
  postProcessMin: 15,
  margin: 0.3,
  taxRate: 0,
  preferredChannelId: 'mercado-livre-classico',
  updatedAt: '2026-11-30T12:00:00.000Z',
  extras: [],
};

const cube: Piece = { ...topper, id: 'cube', name: 'Cubo infinito mini', printHours: 0.5, netWeightG: 8.8, colorSwaps: 0, postProcessMin: 2 };

describe('buildPriceReport', () => {
  it('shows the Topper de bolo with the default channels exactly as evaluatePiece does', () => {
    const report = buildPriceReport({ params, channels: DEFAULT_CHANNELS, pieces: [topper] });
    expect(report.missingParams).toBe(false);
    expect(report.pieces).toHaveLength(1);

    const [entry] = report.pieces;
    expect(entry.result).toEqual(evaluatePiece(draftFromPiece(topper), params, PRINTERS, DEFAULT_CHANNELS));
    expect(entry.featured?.channel.id).toBe('mercado-livre-classico');
    expect(entry.featured?.indicated).toMatchObject({ status: 'available', price: 39.9 });
    expect(entry.featured?.minimum).toMatchObject({ status: 'available', price: 29.9 });
    if (entry.featured?.indicated.status !== 'available' || entry.result.status !== 'ready') throw new Error('expected a quote');
    expect(entry.featured.indicated.exactPrice).toBeCloseTo(39.13, 2);
    expect(entry.result.cost.totalCost).toBeCloseTo(15.85, 2);
    expect(entry.result.quotes).toHaveLength(DEFAULT_CHANNELS.length);
  });

  it('prices every piece with the current tax of the parameters, not the one recorded in the piece', () => {
    const saved = { ...topper, taxRate: 0.06, preferredChannelId: 'canal-removido' };
    const untaxed = buildPriceReport({ params, channels: DEFAULT_CHANNELS, pieces: [saved] });
    expect(untaxed.pieces[0].result).toEqual(evaluatePiece(draftFromPiece(topper), params, PRINTERS, DEFAULT_CHANNELS));
    expect(untaxed.pieces[0].featured?.channel.id).toBe(DEFAULT_CHANNELS[0].id);
    expect(untaxed.taxNotConsidered).toBe(true);

    const taxedParams = { ...params, defaultTaxRate: 0.06 };
    const taxed = buildPriceReport({ params: taxedParams, channels: DEFAULT_CHANNELS, pieces: [topper] });
    const [entry] = taxed.pieces;
    if (entry.result.status !== 'ready' || entry.featured?.indicated.status !== 'available') throw new Error('expected a quote');
    expect(entry.result.piece.taxRate).toBe(0.06);
    // Section 4.3 with C = 15.85, F = 6.85, c = 12%, t = 6%, m = 30%: (15.85 + 6.85) / 0.52 = 43.65.
    expect(entry.featured.indicated.exactPrice).toBeCloseTo((entry.result.cost.totalCost + 6.85) / 0.52, 6);
    expect(entry.featured.indicated.price).toBe(43.9);
    expect(taxed.taxNotConsidered).toBe(false);
  });

  it('lists extra materials with their names and line totals, matching the extras cost', () => {
    const withExtras: Piece = {
      ...topper,
      extras: [
        { extraId: 'ima-neodimio', quantity: 2, unitCost: 1 },
        { extraId: 'outro', customName: 'Fita de cetim', quantity: 0.5, unitCost: 3 },
      ],
    };
    const [entry] = buildPriceReport({ params, channels: DEFAULT_CHANNELS, pieces: [withExtras] }).pieces;
    expect(entry.extras).toEqual([
      { name: 'Ímã de neodímio', quantity: 2, unitCost: 1, total: 2 },
      { name: 'Fita de cetim', quantity: 0.5, unitCost: 3, total: 1.5 },
    ]);
    if (entry.result.status !== 'ready') throw new Error('expected a calculation');
    expect(entry.result.cost.extrasCost).toBe(3.5);
  });

  it('limits the report to the requested piece and flags an unknown ID', () => {
    const source = { params, channels: DEFAULT_CHANNELS, pieces: [topper, cube] };
    expect(buildPriceReport(source).pieces.map(({ piece }) => piece.id)).toEqual(['topper', 'cube']);
    expect(buildPriceReport(source, 'cube').pieces.map(({ piece }) => piece.id)).toEqual(['cube']);
    expect(buildPriceReport(source, 'cube').pieceNotFound).toBe(false);
    expect(buildPriceReport(source, 'missing')).toMatchObject({ pieceNotFound: true, pieces: [] });
  });

  it('reports incomplete parameters without pricing any piece', () => {
    const report = buildPriceReport({ params: DEFAULT_PARAMS, channels: DEFAULT_CHANNELS, pieces: [topper] });
    expect(report).toMatchObject({ missingParams: true, pieces: [], printerName: null, printerPowerW: null });
  });

  it('carries the printer, the tariff and the reference dates', () => {
    const report = buildPriceReport({
      params: { ...params, printerId: 'bambu-a1-mini', customPowerW: null, stateUf: 'DF' },
      channels: DEFAULT_CHANNELS,
      pieces: [],
    });
    expect(report).toMatchObject({
      printerName: 'Bambu Lab A1 mini',
      printerPowerW: 80,
      feesReferenceDate: CHANNEL_FEES_REFERENCE_DATE,
      tariff: { uf: 'DF', referenceDate: '2026-11-27' },
    });
    expect(buildPriceReport({ params, channels: DEFAULT_CHANNELS, pieces: [] }))
      .toMatchObject({ printerName: 'Outra', printerPowerW: 350, tariff: undefined });
  });

  it('warns about the tax (RN-14) while the tax of the parameters is 0%, whatever the pieces recorded', () => {
    const source = { params, channels: DEFAULT_CHANNELS, pieces: [topper, { ...cube, taxRate: 0.06 }] };
    expect(buildPriceReport(source).taxNotConsidered).toBe(true);
    expect(buildPriceReport(source, 'cube').taxNotConsidered).toBe(true);
    expect(buildPriceReport({ ...source, pieces: [] }).taxNotConsidered).toBe(true);
    const taxed = { ...source, params: { ...params, defaultTaxRate: 0.06 } };
    expect(buildPriceReport(taxed).taxNotConsidered).toBe(false);
    expect(buildPriceReport({ ...taxed, pieces: [] }).taxNotConsidered).toBe(false);
  });
});

describe('isSavedPieceCurrent', () => {
  const { id: _id, updatedAt: _updatedAt, ...fields } = topper;
  void _id;
  void _updatedAt;

  it('accepts only a screen that matches the saved piece', () => {
    expect(isSavedPieceCurrent(topper, fields)).toBe(true);
    expect(isSavedPieceCurrent(topper, { ...fields, name: ' Topper de bolo ' })).toBe(true);
    expect(isSavedPieceCurrent(undefined, fields)).toBe(false);
    expect(isSavedPieceCurrent(topper, { ...fields, netWeightG: 36 })).toBe(false);
    expect(isSavedPieceCurrent(topper, { ...fields, name: 'Outro nome' })).toBe(false);
    expect(isSavedPieceCurrent(topper, { ...fields, margin: NaN })).toBe(false);
    expect(isSavedPieceCurrent(topper, { ...fields, preferredChannelId: 'shopee' })).toBe(false);
    expect(isSavedPieceCurrent(topper, { ...fields, filamentPricePerKg: 99 })).toBe(false);
    expect(isSavedPieceCurrent(topper, { ...fields, extras: [{ extraId: 'lixa', quantity: 1, unitCost: 1 }] })).toBe(false);
  });

  it('ignores the tax, which screen and report both read from the parameters', () => {
    const withAnotherTax = { ...fields, taxRate: 0.06 };
    expect(isSavedPieceCurrent(topper, withAnotherTax)).toBe(true);
    expect(isSavedPieceCurrent({ ...topper, taxRate: 0.06 }, fields)).toBe(true);
  });

  it('compares each extra material', () => {
    const extras = [{ extraId: 'outro', customName: 'Fita', quantity: 1, unitCost: 2 }];
    expect(isSavedPieceCurrent({ ...topper, extras }, { ...fields, extras: [{ ...extras[0] }] })).toBe(true);
    expect(isSavedPieceCurrent({ ...topper, extras }, { ...fields, extras: [{ ...extras[0], unitCost: 3 }] })).toBe(false);
  });
});

describe('report formatting', () => {
  it('formats decimals and dates in pt-BR', () => {
    expect(formatDecimal(5000)).toBe('5.000');
    expect(formatDecimal(1.5)).toBe('1,5');
    expect(formatDecimal(0.8, 4, 2)).toBe('0,80');
    expect(formatDecimal(0.8343, 4, 2)).toBe('0,8343');
    expect(formatIsoDate('2026-11-27')).toBe('27/11/2026');
    expect(formatLongDate(new Date(2026, 10, 30, 12))).toBe('30 de novembro de 2026');
  });
});
