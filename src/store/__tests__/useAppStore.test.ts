import { describe, expect, it } from 'vitest';
import { DEFAULT_CHANNELS, DEFAULT_PARAMS } from '../../domain/defaults';
import type { Piece } from '../../domain/types';
import { STORAGE_KEY, createAppStore } from '../useAppStore';

const piece: Piece = {
  id: 'topper',
  name: 'Topper de bolo',
  printHours: 1.5,
  netWeightG: 35,
  colorSwaps: 3,
  postProcessMin: 15,
  margin: 0.3,
  taxRate: 0,
  updatedAt: '2026-11-30T12:00:00.000Z',
  extras: [{ extraId: 'ima-neodimio', quantity: 2, unitCost: 1 }],
};

function createMemoryStorage() {
  const values = new Map<string, string>();

  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

describe('app store persistence', () => {
  it('loads parameters, channels and pieces in a fresh store after saving', async () => {
    const storage = createMemoryStorage();
    const first = createAppStore(() => storage);
    await first.persist.rehydrate();

    first.getState().updateParams({ stateUf: 'DF', energyPricePerKwh: 0.8343 });
    first.getState().setChannels(DEFAULT_CHANNELS.map((channel) => ({ ...channel, enabled: false })));
    first.getState().setPieces([piece]);

    const raw = storage.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    const saved = JSON.parse(raw!);
    expect(saved.version).toBe(1);
    expect(Object.keys(saved.state).sort()).toEqual(['channels', 'params', 'pieces']);

    const reloaded = createAppStore(() => storage);
    expect(reloaded.getState().pieces).toEqual([]);
    await reloaded.persist.rehydrate();
    expect(reloaded.getState().params).toMatchObject({ stateUf: 'DF', energyPricePerKwh: 0.8343 });
    expect(reloaded.getState().channels.every((channel) => !channel.enabled)).toBe(true);
    expect(reloaded.getState().pieces).toEqual([piece]);
    expect(reloaded.getState().storageWarning).toBeNull();
  });

  it('adds the new fields to a previous snapshot and saves version 1', async () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({
      version: 0,
      state: {
        params: { ...DEFAULT_PARAMS, stateUf: undefined, energyPriceEdited: undefined, printerCost: 4249 },
        channels: DEFAULT_CHANNELS,
        pieces: [{ ...piece, extras: undefined }],
      },
    }));

    const store = createAppStore(() => storage);
    await store.persist.rehydrate();
    expect(store.getState().params).toMatchObject({ stateUf: null, energyPriceEdited: false, printerCost: 4249 });
    expect(store.getState().pieces).toEqual([{ ...piece, extras: [] }]);
    expect(store.getState().storageWarning).toBeNull();
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).version).toBe(1);
  });

  it.each([
    '{invalid json',
    'null',
    '{"version":1}',
    JSON.stringify({ version: 1, state: { params: {}, channels: [], pieces: [piece] } }),
    JSON.stringify({
      version: 1,
      state: {
        params: DEFAULT_PARAMS,
        channels: [{ ...DEFAULT_CHANNELS[0], tiers: [{ ...DEFAULT_CHANNELS[0].tiers[0], minPrice: 10 }] }],
        pieces: [],
      },
    }),
  ])('discards an invalid snapshot and exposes a dismissible warning', async (raw) => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, raw);

    const store = createAppStore(() => storage);
    await store.persist.rehydrate();
    expect(store.persist.hasHydrated()).toBe(true);
    expect(store.getState()).toMatchObject({
      params: DEFAULT_PARAMS,
      channels: DEFAULT_CHANNELS,
      pieces: [],
      storageWarning: 'Os dados salvos estavam corrompidos. Os valores padrão foram restaurados.',
    });
    expect(storage.getItem(STORAGE_KEY)).toBeNull();

    store.getState().dismissStorageWarning();
    expect(store.getState().storageWarning).toBeNull();
  });

  it('keeps defaults usable when the browser blocks local storage', async () => {
    const store = createAppStore(() => { throw new Error('Blocked'); });
    await store.persist.rehydrate();

    expect(store.getState().storageWarning).toBe('O armazenamento do navegador está indisponível.');
    store.getState().updateParams({ printerCost: 1500 });
    expect(store.getState().params.printerCost).toBe(1500);
  });
});
