import { describe, expect, it } from 'vitest';
import { draftFromPiece, evaluatePiece, type PieceDraft } from '../calculator';
import { DEFAULT_CHANNELS, DEFAULT_PARAMS } from '../defaults';
import { PRINTERS } from '../printers';

const topper: PieceDraft = {
  printHours: '1,5', netWeightG: '35', colorSwaps: 3, postProcessMin: '15',
  filamentPricePerKg: '', margin: '30', extras: [],
};

const params = {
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

describe('evaluatePiece', () => {
  it('reports unresolved parameters before showing quotes', () => {
    expect(evaluatePiece(topper, DEFAULT_PARAMS, PRINTERS, DEFAULT_CHANNELS)).toMatchObject({
      status: 'missing-params', fields: expect.arrayContaining(['energyPricePerKwh', 'printerId']),
    });
  });

  it('uses comma input and returns the expected Topper quote', () => {
    const result = evaluatePiece(topper, params, PRINTERS, DEFAULT_CHANNELS);
    expect(result).toMatchObject({
      status: 'ready',
      quotes: [
        expect.objectContaining({
          channel: expect.objectContaining({ id: 'mercado-livre-classico' }),
          indicated: expect.objectContaining({ price: 39.9 }),
          minimum: expect.objectContaining({ price: 29.9 }),
        }),
        ...DEFAULT_CHANNELS.slice(1).map(() => expect.any(Object)),
      ],
    });
    if (result.status !== 'ready') return;
    const quote = result.quotes[0].indicated;
    if (quote.status === 'available') expect(quote.exactPrice).toBeCloseTo(39.13, 2);
  });

  it('keeps the minimum available when the desired margin is invalid', () => {
    const result = evaluatePiece({ ...topper, margin: '10' }, params, PRINTERS, DEFAULT_CHANNELS);
    expect(result).toMatchObject({
      status: 'ready',
      quotes: expect.arrayContaining([expect.objectContaining({
        minimum: expect.objectContaining({ status: 'available', price: 29.9 }),
        indicated: { status: 'invalid-margin' },
      })]),
    });
  });

  it('requires the extra cost and custom material name before pricing', () => {
    const item = { value: 'outro', quantity: '2', unitCost: '1,00' };
    expect(evaluatePiece({ ...topper, extras: [item] }, params, PRINTERS, DEFAULT_CHANNELS))
      .toEqual({ status: 'invalid-extras' });
    const result = evaluatePiece(
      { ...topper, extras: [{ ...item, customName: 'Ímã avulso' }] },
      params, PRINTERS, DEFAULT_CHANNELS,
    );
    expect(result).toMatchObject({ status: 'ready', cost: { extrasCost: 2 } });
  });

  it('accepts more than one "Outro", each with its own name, quantity and cost (RN-11)', () => {
    const extras = [
      { value: 'outro', customName: 'Fita de cetim', quantity: '2', unitCost: '1,5' },
      { value: 'ima-neodimio', quantity: '2', unitCost: '1' },
      { value: 'outro', customName: 'Glitter', quantity: '1', unitCost: '0,75' },
    ];
    const result = evaluatePiece({ ...topper, extras }, params, PRINTERS, DEFAULT_CHANNELS);
    if (result.status !== 'ready') throw new Error('expected a calculation');
    expect(result.piece.extras).toEqual([
      { extraId: 'outro', customName: 'Fita de cetim', quantity: 2, unitCost: 1.5 },
      { extraId: 'ima-neodimio', quantity: 2, unitCost: 1 },
      { extraId: 'outro', customName: 'Glitter', quantity: 1, unitCost: 0.75 },
    ]);
    // 2 × 1.50 + 2 × 1.00 + 1 × 0.75
    expect(result.cost.extrasCost).toBeCloseTo(5.75, 10);
    expect(result.cost.totalCost).toBeCloseTo(result.cost.printCost + 5.75, 10);

    const saved = { ...result.piece, id: 'p', name: 'Topper', updatedAt: '2026-11-30T12:00:00.000Z' };
    expect(draftFromPiece(saved).extras).toEqual(extras);

    const unnamed = [...extras.slice(0, 2), { ...extras[2], customName: ' ' }];
    expect(evaluatePiece({ ...topper, extras: unnamed }, params, PRINTERS, DEFAULT_CHANNELS)).toEqual({ status: 'invalid-extras' });
  });
});
