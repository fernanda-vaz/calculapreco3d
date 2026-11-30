'use client';

import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { appStore, useAppStore } from '../../store/useAppStore';
import { Calculator } from './Calculator';
import styles from './calculator.module.css';

function serverHasHydrated() {
  return false;
}

export function CalculatorRoute() {
  const id = useSearchParams().get('peca');
  const piece = useAppStore((state) => state.pieces.find((item) => item.id === id));
  const hydrated = useSyncExternalStore(appStore.persist.onFinishHydration, appStore.persist.hasHydrated, serverHasHydrated);

  if (!id || piece) return <Calculator key={piece ? `piece:${piece.id}` : 'new'} initialPiece={piece} />;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Calcula preço 3D</h1>
      </header>
      <p role="status">{hydrated ? 'A peça não foi encontrada neste navegador.' : 'Carregando peça…'}</p>
    </main>
  );
}
