'use client';

import { useStore } from 'zustand';
import { persist, type PersistStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { DEFAULT_CHANNELS, DEFAULT_PARAMS } from '../domain/defaults';
import type { Channel, Params, Piece } from '../domain/types';
import { migrateSavedState, savedStateSchema, STORAGE_VERSION, type SavedState } from './schema';

export const STORAGE_KEY = 'preco3d:v1';
const corrupted = Symbol('corrupted saved state');
const unavailable = Symbol('unavailable storage');

type BrowserStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

type AppState = SavedState & {
  storageWarning: string | null;
  updateParams: (changes: Partial<Params>) => void;
  setChannels: (channels: Channel[]) => void;
  setPieces: (pieces: Piece[]) => void;
  savePiece: (piece: Piece) => void;
  deletePiece: (id: string) => void;
  replaceSavedState: (state: SavedState) => void;
  dismissStorageWarning: () => void;
};

function defaults(): SavedState {
  return {
    params: { ...DEFAULT_PARAMS },
    channels: structuredClone(DEFAULT_CHANNELS),
    pieces: [],
  };
}

function browserStorage(): BrowserStorage | undefined {
  return typeof window === 'undefined' ? undefined : window.localStorage;
}

function createStorage(getStorage: () => BrowserStorage | undefined): PersistStorage<unknown> {
  return {
    getItem(name) {
      let raw: string | null | undefined;
      try {
        raw = getStorage()?.getItem(name);
      } catch {
        return { state: unavailable, version: STORAGE_VERSION };
      }
      if (raw == null) return null;

      try {
        const envelope: unknown = JSON.parse(raw);
        if (typeof envelope === 'object' && envelope !== null && 'state' in envelope) {
          const version = 'version' in envelope ? envelope.version : 0;
          if (typeof version === 'number' && Number.isInteger(version)) {
            return { state: envelope.state, version };
          }
        }
      } catch {
        // A malformed envelope is recovered by the same path as invalid data.
      }
      return { state: corrupted, version: STORAGE_VERSION };
    },
    setItem(name, value) {
      try {
        getStorage()?.setItem(name, JSON.stringify(value));
      } catch {
        // The store remains usable in memory if browser storage becomes unavailable.
      }
    },
    removeItem(name) {
      try {
        getStorage()?.removeItem(name);
      } catch {
        // A blocked storage operation cannot prevent recovery in memory.
      }
    },
  };
}

export function createAppStore(getStorage: () => BrowserStorage | undefined = browserStorage) {
  const storage = createStorage(getStorage);

  return createStore<AppState>()(persist<AppState, [], [], unknown>(
    (set) => ({
      ...defaults(),
      storageWarning: null,
      updateParams: (changes) => set(({ params }) => ({ params: { ...params, ...changes } })),
      setChannels: (channels) => set({ channels }),
      setPieces: (pieces) => set({ pieces }),
      savePiece: (piece) => set(({ pieces }) => ({
        pieces: pieces.some(({ id }) => id === piece.id)
          ? pieces.map((current) => current.id === piece.id ? piece : current)
          : [piece, ...pieces],
      })),
      deletePiece: (id) => set(({ pieces }) => ({ pieces: pieces.filter((piece) => piece.id !== id) })),
      replaceSavedState: ({ params, channels, pieces }) => set({ params, channels, pieces, storageWarning: null }),
      dismissStorageWarning: () => set({ storageWarning: null }),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage,
      skipHydration: true,
      partialize: ({ params, channels, pieces }) => ({ params, channels, pieces }),
      migrate(saved, version) {
        try {
          return migrateSavedState(saved, version);
        } catch {
          return corrupted;
        }
      },
      merge(saved, current) {
        if (saved === undefined) return current;
        if (saved === unavailable) {
          return { ...current, storageWarning: 'O armazenamento do navegador está indisponível.' };
        }

        const parsed = savedStateSchema.safeParse(saved);
        if (parsed.success) return { ...current, ...parsed.data };

        storage.removeItem(STORAGE_KEY);
        return {
          ...current,
          ...defaults(),
          storageWarning: 'Os dados salvos estavam corrompidos. Os valores padrão foram restaurados.',
        };
      },
    },
  ));
}

export const appStore = createAppStore();

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
