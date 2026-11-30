import { describe, expect, it } from 'vitest';
import { draftFromPiece } from '../../domain/calculator';
import type { Piece } from '../../domain/types';
import { createAppStore } from '../useAppStore';

const piece: Piece = {
  id: 'topper',
  name: 'Topper de bolo',
  printHours: 1.5,
  netWeightG: 35,
  colorSwaps: 3,
  postProcessMin: 15,
  filamentPricePerKg: 120.5,
  margin: 0.305,
  taxRate: 0,
  preferredChannelId: 'mercado-livre-classico',
  updatedAt: '2026-11-30T12:00:00.000Z',
  extras: [{ extraId: 'outro', customName: 'Ímã maior', quantity: 2, unitCost: 1.25 }],
};

describe('saved pieces', () => {
  it('restores the original inputs including decimal values and extra materials', () => {
    expect(draftFromPiece(piece)).toEqual({
      printHours: '1,5',
      netWeightG: '35',
      colorSwaps: 3,
      postProcessMin: '15',
      filamentPricePerKg: '120,5',
      margin: '30,5',
      extras: [{ value: 'outro', customName: 'Ímã maior', quantity: '2', unitCost: '1,25' }],
    });
  });

  it('updates an existing piece and deletes only the requested ID across reloads', async () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    };
    const store = createAppStore(() => storage);
    store.getState().savePiece(piece);
    store.getState().savePiece({ ...piece, id: 'copy', name: 'Topper de bolo (cópia)' });
    store.getState().savePiece({ ...piece, netWeightG: 40 });
    expect(store.getState().pieces).toHaveLength(2);
    store.getState().deletePiece('copy');

    const reopened = createAppStore(() => storage);
    await reopened.persist.rehydrate();
    expect(reopened.getState().pieces).toEqual([{ ...piece, netWeightG: 40 }]);
  });
});
