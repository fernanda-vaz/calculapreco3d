'use client';

import { useStore } from 'zustand';
import { persist, type PersistStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { DEFAULT_CHANNELS, DEFAULT_PARAMS } from '@/domain/defaults';
import type { Channel, Params, Piece } from '@/domain/types';
import { createId } from './ids';
import { migrateSavedState, pieceSchema, savedStateSchema, STORAGE_VERSION, type SavedState } from './schema';

export const STORAGE_KEY = 'preco3d:v1';
const corrupted = Symbol('corrupted saved state');
const unavailable = Symbol('unavailable storage');

type BrowserStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Why the saved data could not be used; the text shown to the user lives in the interface. */
export type StorageWarning = 'unavailable' | 'corrupted';

/** A piece as the screens hand it over: the store assigns the ID and the save time. */
export type PieceToSave = Omit<Piece, 'id' | 'updatedAt'> & { id?: string };

type AppState = SavedState & {
  storageWarning: StorageWarning | null;
  updateParams: (changes: Partial<Params>) => void;
  /** Adds the channel, or replaces the one with the same ID. */
  saveChannel: (channel: Channel) => void;
  toggleChannel: (id: string) => void;
  /** Adds the piece, or replaces the one with the same ID. Returns null when the piece is not valid. */
  savePiece: (piece: PieceToSave) => Piece | null;
  duplicatePiece: (id: string) => Piece | null;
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
    (set, get) => ({
      ...defaults(),
      storageWarning: null,
      updateParams: (changes) => set(({ params }) => ({ params: { ...params, ...changes } })),
      saveChannel: (channel) => set(({ channels }) => ({
        channels: channels.some(({ id }) => id === channel.id)
          ? channels.map((current) => current.id === channel.id ? channel : current)
          : [...channels, channel],
      })),
      toggleChannel: (id) => set(({ channels }) => ({
        channels: channels.map((channel) => channel.id === id ? { ...channel, enabled: !channel.enabled } : channel),
      })),
      savePiece: (piece) => {
        const saved = pieceSchema.safeParse({
          ...piece,
          id: piece.id ?? createId(),
          updatedAt: new Date().toISOString(),
        });
        if (!saved.success) return null;

        set(({ pieces }) => ({
          pieces: pieces.some(({ id }) => id === saved.data.id)
            ? pieces.map((current) => current.id === saved.data.id ? saved.data : current)
            : [saved.data, ...pieces],
        }));
        return saved.data;
      },
      duplicatePiece: (id) => {
        const original = get().pieces.find((piece) => piece.id === id);
        if (!original) return null;

        return get().savePiece({
          ...original,
          id: undefined,
          name: `${original.name} (cópia)`,
          extras: original.extras.map((extra) => ({ ...extra })),
        });
      },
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
          return { ...current, storageWarning: 'unavailable' };
        }

        const parsed = savedStateSchema.safeParse(saved);
        if (parsed.success) return { ...current, ...parsed.data };

        storage.removeItem(STORAGE_KEY);
        return {
          ...current,
          ...defaults(),
          storageWarning: 'corrupted',
        };
      },
    },
  ));
}

export const appStore = createAppStore();

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
