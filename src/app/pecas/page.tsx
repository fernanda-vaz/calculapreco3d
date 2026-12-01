'use client';

import { Cube } from '@phosphor-icons/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { MissingParamsNotice } from '../../components/calculator/Results';
import { PrintLink } from '../../components/report/PrintLink';
import { Toast } from '../../components/ui/Toast';
import { draftFromPiece, evaluatePiece } from '../../domain/calculator';
import { formatBRL } from '../../domain/format';
import { PRINTERS } from '../../domain/printers';
import { resolveParams } from '../../domain/resolveParams';
import type { Piece } from '../../domain/types';
import { appStore, useAppStore } from '../../store/useAppStore';
import styles from '../../components/calculator/calculator.module.css';
import pieceStyles from './pieces.module.css';

export default function PiecesPage() {
  const pieces = useAppStore((state) => state.pieces);
  const channels = useAppStore((state) => state.channels);
  const params = useAppStore((state) => state.params);
  const router = useRouter();
  const [pending, setPending] = useState<Piece | null>(null);
  const [notice, setNotice] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);
  const missingParams = Array.isArray(resolveParams(params, PRINTERS));

  // The button that opened the confirmation is removed with its piece, so focus returns to the page title.
  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    heading.current?.focus();
  }, [pieces]);

  function duplicate(piece: Piece) {
    appStore.getState().savePiece({
      ...piece,
      id: crypto.randomUUID(),
      name: `${piece.name} (cópia)`,
      updatedAt: new Date().toISOString(),
      extras: piece.extras.map((extra) => ({ ...extra })),
    });
    setNotice('Peça duplicada.');
  }

  function remove() {
    if (!pending) return;
    focusHeading.current = true;
    appStore.getState().deletePiece(pending.id);
    setPending(null);
    setNotice('Peça excluída.');
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 ref={heading} tabIndex={-1}>Peças</h1>
        {pieces.length > 0 && <PrintLink />}
      </header>
      {pieces.length > 0 && missingParams && <MissingParamsNotice />}
      {pieces.length === 0 && (
        <GlassCard>
          <EmptyState icon={<Cube />} message="Nenhuma peça salva." actionLabel="Calcular uma peça"
            onAction={() => router.push('/')} />
        </GlassCard>
      )}
      {pieces.map((piece) => {
        const result = evaluatePiece(draftFromPiece(piece), params, PRINTERS, channels);
        const quote = result.status === 'ready'
          ? result.quotes.find(({ channel }) => channel.id === piece.preferredChannelId) ?? result.quotes[0]
          : undefined;
        return (
          <GlassCard key={piece.id} title={piece.name}>
            {quote && <p className={styles.detail}>{quote.channel.name}</p>}
            <p className={pieceStyles.price}>
              {quote?.indicated.status === 'available' ? formatBRL(quote.indicated.price) : 'Preço indisponível'}
            </p>
            <div className={pieceStyles.actions}>
              <Link className={pieceStyles.link} href={`/?peca=${encodeURIComponent(piece.id)}`}
                aria-label={`Abrir ${piece.name}`}>Abrir</Link>
              <Button variant="secondary" aria-label={`Duplicar ${piece.name}`} onClick={() => duplicate(piece)}>Duplicar</Button>
              <Button variant="secondary" aria-label={`Excluir ${piece.name}`} onClick={() => setPending(piece)}>Excluir</Button>
            </div>
          </GlassCard>
        );
      })}
      <BottomSheet title="Excluir peça" open={pending !== null} onClose={() => setPending(null)}>
        {pending && <p>Excluir “{pending.name}” dos registros salvos?</p>}
        <div className={pieceStyles.actions}>
          <Button onClick={remove}>Confirmar exclusão</Button>
          <Button variant="secondary" onClick={() => setPending(null)}>Cancelar</Button>
        </div>
      </BottomSheet>
      {notice && <div className={styles.notice}><Toast message={notice} onDismiss={() => setNotice('')} /></div>}
    </main>
  );
}
