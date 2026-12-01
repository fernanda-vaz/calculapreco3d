'use client';

import { useSearchParams } from 'next/navigation';
import { PageShell } from '@/components/layout/PageShell';
import { useHydrated } from '@/hooks/useHydrated';
import { useAppStore } from '@/store/useAppStore';
import { Calculator } from './Calculator';

/** Opens the calculator blank, or with the saved piece named in `?peca=`. */
export function CalculatorRoute() {
  const id = useSearchParams().get('peca');
  const piece = useAppStore((state) => state.pieces.find((item) => item.id === id));
  const hydrated = useHydrated();

  if (!id || piece) return <Calculator key={piece ? `piece:${piece.id}` : 'new'} initialPiece={piece} />;

  return (
    <PageShell title="Calcula preço 3D">
      <p role="status">{hydrated ? 'A peça não foi encontrada neste navegador.' : 'Carregando peça…'}</p>
    </PageShell>
  );
}
