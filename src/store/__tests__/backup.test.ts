import { describe, expect, it } from 'vitest';
import { DEFAULT_CHANNELS, DEFAULT_PARAMS } from '@/domain/defaults';
import { energyDefaultsForState, findPrinter } from '@/domain/parameterCatalog';
import { exportBackup, importBackup } from '@/store/backup';
import type { SavedState } from '@/store/schema';
import { createAppStore } from '@/store/useAppStore';

const snapshot: SavedState = {
  params: { ...DEFAULT_PARAMS, ...energyDefaultsForState('DF'), printerId: 'bambu-a1-mini' },
  channels: DEFAULT_CHANNELS,
  pieces: [{
    id: 'topper',
    name: 'Topper de bolo',
    printHours: 1.5,
    netWeightG: 35,
    colorSwaps: 3,
    postProcessMin: 15,
    margin: 0.3,
    taxRate: 0,
    preferredChannelId: DEFAULT_CHANNELS[0].id,
    updatedAt: '2026-11-30T12:00:00.000Z',
    extras: [{ extraId: 'ima-neodimio', quantity: 2, unitCost: 1 }],
  }],
};

describe('parameter catalogs', () => {
  it('supplies the tariff and clears the edited flag when restoring the catalog', () => {
    expect(energyDefaultsForState('DF')).toEqual({
      stateUf: 'DF', energyPricePerKwh: 0.8343, energyPriceEdited: false,
    });
    expect(energyDefaultsForState(null)).toEqual({
      stateUf: null, energyPricePerKwh: null, energyPriceEdited: false,
    });
  });

  it('returns catalog power only for a known printer', () => {
    expect(findPrinter('bambu-a1-mini')?.avgPowerW).toBe(80);
    expect(findPrinter('outra')).toBeUndefined();
  });
});

describe('backup JSON', () => {
  it('restores the full exported state and persists it in one write', async () => {
    let saved: string | null = null;
    let writes = 0;
    const storage = {
      getItem: () => saved,
      setItem: (_key: string, value: string) => { saved = value; writes++; },
      removeItem: () => { saved = null; },
    };
    const store = createAppStore(() => storage);
    const imported = importBackup(exportBackup(snapshot));
    expect(imported).toEqual(snapshot);

    store.getState().replaceSavedState(imported);
    expect(writes).toBe(1);
    const reopened = createAppStore(() => storage);
    await reopened.persist.rehydrate();
    expect(reopened.getState()).toMatchObject(snapshot);
  });

  it('migrates a version 0 backup before restoring it', () => {
    const backup = JSON.stringify({
      version: 0,
      state: {
        ...snapshot,
        params: { ...snapshot.params, stateUf: undefined, energyPriceEdited: undefined },
        pieces: snapshot.pieces.map((piece) => ({ ...piece, extras: undefined })),
      },
    });
    const imported = importBackup(backup);
    expect(imported.params).toMatchObject({ stateUf: null, energyPriceEdited: false });
    expect(imported.pieces[0].extras).toEqual([]);
  });

  it.each([
    '{arquivo inválido',
    JSON.stringify({ version: 57, state: snapshot }),
    JSON.stringify({ version: 1, state: { ...snapshot, pieces: [{ ...snapshot.pieces[0], margin: 0.1 }] } }),
  ])('rejects an invalid backup without modifying current data', (backup) => {
    const store = createAppStore();
    store.getState().replaceSavedState(snapshot);
    expect(() => store.getState().replaceSavedState(importBackup(backup))).toThrow();
    expect(store.getState()).toMatchObject(snapshot);
  });
});
