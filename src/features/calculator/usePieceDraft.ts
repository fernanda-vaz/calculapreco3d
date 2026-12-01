'use client';

import { useState } from 'react';
import { featuredQuote } from '@/domain/calculator';
import { isSavedPieceCurrent } from '@/domain/report';
import type { Piece } from '@/domain/types';
import { draftFromPiece, EMPTY_PIECE_DRAFT, evaluatePiece, type PieceDraft } from '@/forms/pieceDraft';
import { useAppStore } from '@/store/useAppStore';

/** State and actions of the piece being calculated. Parameters and channels are only read. */
export function usePieceDraft(initialPiece?: Piece) {
  const params = useAppStore((state) => state.params);
  const channels = useAppStore((state) => state.channels);
  const savePiece = useAppStore((state) => state.savePiece);
  const [draft, setDraft] = useState(() => initialPiece ? draftFromPiece(initialPiece) : EMPTY_PIECE_DRAFT);
  const [name, setName] = useState(initialPiece?.name ?? '');
  const [channelId, setChannelId] = useState(initialPiece?.preferredChannelId);
  const [savedId, setSavedId] = useState(initialPiece?.id);
  const savedPiece = useAppStore((state) => state.pieces.find((item) => item.id === savedId));

  const result = evaluatePiece(draft, params, channels);
  const ready = result.status === 'ready' ? result : undefined;
  const quote = ready && featuredQuote(ready.quotes, channelId);
  const margin = ready?.piece.margin ?? null;

  function setField<K extends keyof PieceDraft>(field: K, value: PieceDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  /** Saves the piece on screen; false when it is not ready to be saved. */
  function save(): boolean {
    if (!ready || !quote || margin === null) return false;
    const saved = savePiece({ ...ready.piece, margin, name, id: savedId, preferredChannelId: quote.channel.id });
    if (saved) setSavedId(saved.id);
    return saved !== null;
  }

  /** Clears only the piece: parameters, channels and saved pieces stay as they are. */
  function reset() {
    setDraft(EMPTY_PIECE_DRAFT);
    setName('');
    setChannelId(undefined);
    setSavedId(undefined);
  }

  return {
    draft,
    name,
    result,
    quote,
    channels,
    savedId,
    taxRate: params.defaultTaxRate,
    canSave: Boolean(quote) && name.trim() !== '' && margin !== null,
    // The report is built from the saved piece, so printing waits until it matches the screen.
    canPrint: ready !== undefined &&
      isSavedPieceCurrent(savedPiece, { ...ready.piece, name, preferredChannelId: quote?.channel.id }),
    setName,
    setField,
    selectChannel: setChannelId,
    save,
    reset,
  };
}
