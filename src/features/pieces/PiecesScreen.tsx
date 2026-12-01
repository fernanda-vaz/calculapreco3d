'use client';

import { Cube } from '@phosphor-icons/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Detail, MissingParamsNotice } from '@/components/layout/Notice';
import { PageShell } from '@/components/layout/PageShell';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { ToastRegion } from '@/components/ui/ToastRegion';
import { featuredQuote, quotePiece } from '@/domain/calculator';
import { formatBRL } from '@/domain/format';
import { resolveParams } from '@/domain/resolveParams';
import type { Piece } from '@/domain/types';
import { PrintLink } from '@/features/report/PrintLink';
import { useFocusAfterRender } from '@/hooks/useFocusAfterRender';
import { useToast } from '@/hooks/useToast';
import { useAppStore } from '@/store/useAppStore';
import styles from './pieces.module.css';

export function PiecesScreen() {
  const pieces = useAppStore((state) => state.pieces);
  const channels = useAppStore((state) => state.channels);
  const params = useAppStore((state) => state.params);
  const duplicatePiece = useAppStore((state) => state.duplicatePiece);
  const deletePiece = useAppStore((state) => state.deletePiece);
  const router = useRouter();
  const [pending, setPending] = useState<Piece | null>(null);
  const toast = useToast();
  const heading = useRef<HTMLHeadingElement>(null);
  const focusAfterRender = useFocusAfterRender();
  const missingParams = Array.isArray(resolveParams(params));

  const rows = pieces.map((piece) => {
    const result = quotePiece(piece, params, channels);
    return { piece, quote: result.status === 'ready' ? featuredQuote(result.quotes, piece.preferredChannelId) : undefined };
  });

  function duplicate(piece: Piece) {
    if (duplicatePiece(piece.id)) toast.show('Peça duplicada.');
  }

  function remove() {
    if (!pending) return;
    deletePiece(pending.id);
    setPending(null);
    toast.show('Peça excluída.');
    // The button that opened the confirmation is removed with its piece, so focus returns to the page title.
    focusAfterRender(() => heading.current?.focus());
  }

  return (
    <PageShell title="Peças" titleRef={heading} actions={pieces.length > 0 && <PrintLink />}>
      {pieces.length > 0 && missingParams && <MissingParamsNotice />}
      {pieces.length === 0 && (
        <GlassCard>
          <EmptyState icon={<Cube />} message="Nenhuma peça salva." actionLabel="Calcular uma peça"
            onAction={() => router.push('/')} />
        </GlassCard>
      )}
      {rows.map(({ piece, quote }) => (
        <GlassCard key={piece.id} title={piece.name}>
          {quote && <Detail>{quote.channel.name}</Detail>}
          <p className={styles.price}>
            {quote?.indicated.status === 'available' ? formatBRL(quote.indicated.price) : 'Preço indisponível'}
          </p>
          <div className={styles.actions}>
            <Link className={styles.link} href={`/?peca=${encodeURIComponent(piece.id)}`}
              aria-label={`Abrir ${piece.name}`}>Abrir</Link>
            <Button variant="secondary" aria-label={`Duplicar ${piece.name}`} onClick={() => duplicate(piece)}>Duplicar</Button>
            <Button variant="secondary" aria-label={`Excluir ${piece.name}`} onClick={() => setPending(piece)}>Excluir</Button>
          </div>
        </GlassCard>
      ))}
      <BottomSheet title="Excluir peça" open={pending !== null} onClose={() => setPending(null)}>
        {pending && <p>Excluir “{pending.name}” dos registros salvos?</p>}
        <div className={styles.actions}>
          <Button onClick={remove}>Confirmar exclusão</Button>
          <Button variant="secondary" onClick={() => setPending(null)}>Cancelar</Button>
        </div>
      </BottomSheet>
      <ToastRegion {...toast} />
    </PageShell>
  );
}
