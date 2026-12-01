import { describe, expect, it } from 'vitest';
import { DEFAULT_CHANNELS, DEFAULT_PARAMS } from '@/domain/defaults';
import type { Piece } from '@/domain/types';
import { STORAGE_KEY, createAppStore } from '@/store/useAppStore';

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
    for (const { id } of DEFAULT_CHANNELS) first.getState().toggleChannel(id);
    const savedPiece = first.getState().savePiece(piece);
    expect(savedPiece).toMatchObject({ ...piece, updatedAt: expect.any(String) });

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
    expect(reloaded.getState().pieces).toEqual([savedPiece]);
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
      storageWarning: 'corrupted',
    });
    expect(storage.getItem(STORAGE_KEY)).toBeNull();

    store.getState().dismissStorageWarning();
    expect(store.getState().storageWarning).toBeNull();
  });

  it('keeps defaults usable when the browser blocks local storage', async () => {
    const store = createAppStore(() => { throw new Error('Blocked'); });
    await store.persist.rehydrate();

    expect(store.getState().storageWarning).toBe('unavailable');
    store.getState().updateParams({ printerCost: 1500 });
    expect(store.getState().params.printerCost).toBe(1500);
  });
});

describe('app store actions', () => {
  it('assigns an ID and a save time to a new piece, and keeps the ID when the piece is saved again', () => {
    const store = createAppStore(() => createMemoryStorage());
    const fields = { ...piece, id: undefined };

    const created = store.getState().savePiece(fields);
    expect(created?.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(Number.isNaN(Date.parse(created!.updatedAt))).toBe(false);

    const updated = store.getState().savePiece({ ...fields, id: created!.id, netWeightG: 40 });
    expect(updated).toMatchObject({ id: created!.id, netWeightG: 40 });
    expect(store.getState().pieces).toEqual([updated]);
  });

  it('refuses a piece that is not valid instead of saving it', () => {
    const store = createAppStore(() => createMemoryStorage());
    expect(store.getState().savePiece({ ...piece, name: '   ' })).toBeNull();
    expect(store.getState().savePiece({ ...piece, margin: 0.1 })).toBeNull();
    expect(store.getState().pieces).toEqual([]);
  });

  it('duplicates a piece under a new ID and deletes only the requested one across reloads', async () => {
    const storage = createMemoryStorage();
    const store = createAppStore(() => storage);
    store.getState().savePiece(piece);
    const copy = store.getState().duplicatePiece(piece.id);
    expect(copy).toMatchObject({ name: 'Topper de bolo (cópia)', extras: piece.extras });
    expect(copy?.id).not.toBe(piece.id);
    expect(store.getState().duplicatePiece('missing')).toBeNull();
    expect(store.getState().pieces).toHaveLength(2);

    store.getState().deletePiece(copy!.id);
    const reopened = createAppStore(() => storage);
    await reopened.persist.rehydrate();
    expect(reopened.getState().pieces).toMatchObject([{ id: piece.id, name: piece.name }]);
  });

  it('adds a new channel, replaces an existing one and toggles it', () => {
    const store = createAppStore(() => createMemoryStorage());
    const [first] = DEFAULT_CHANNELS;
    const custom = { ...first, id: 'encomendas', name: 'Encomendas' };

    store.getState().saveChannel(custom);
    expect(store.getState().channels.at(-1)).toEqual(custom);
    store.getState().saveChannel({ ...first, name: 'ML' });
    expect(store.getState().channels).toHaveLength(DEFAULT_CHANNELS.length + 1);
    expect(store.getState().channels[0].name).toBe('ML');

    store.getState().toggleChannel('encomendas');
    expect(store.getState().channels.at(-1)?.enabled).toBe(false);
    expect(store.getState().channels[0].enabled).toBe(true);
  });
});
