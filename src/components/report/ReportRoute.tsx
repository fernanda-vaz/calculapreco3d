'use client';

import { Printer } from '@phosphor-icons/react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { buildPriceReport } from '../../domain/report';
import { appStore, useAppStore } from '../../store/useAppStore';
import { Button } from '../ui/Button';
import { PrintReport } from './PrintReport';
import styles from './report.module.css';

function serverHasHydrated() {
  return false;
}

export function ReportLoading() {
  return (
    <main className={styles.page}>
      <h1 className="sr-only">Relatório de preços</h1>
      <p role="status">Carregando relatório…</p>
    </main>
  );
}

export function ReportRoute() {
  const pieceId = useSearchParams().get('peca');
  const params = useAppStore((state) => state.params);
  const channels = useAppStore((state) => state.channels);
  const pieces = useAppStore((state) => state.pieces);
  const hydrated = useSyncExternalStore(appStore.persist.onFinishHydration, appStore.persist.hasHydrated, serverHasHydrated);
  const [issuedAt] = useState(() => new Date());

  const report = buildPriceReport({ params, channels, pieces }, pieceId);
  // Nothing is sent to the print dialog while the report cannot show prices.
  const printable = hydrated && !report.missingParams && !report.pieceNotFound;

  useEffect(() => {
    if (!printable) return;
    let cancelled = false;
    // Printing before the web fonts load would lay the PDF out with the fallback font.
    const fontsReady: Promise<unknown> = document.fonts?.ready ?? Promise.resolve();
    void fontsReady.then(() => {
      if (!cancelled) window.print();
    });
    return () => {
      cancelled = true;
    };
  }, [printable]);

  if (!hydrated) return <ReportLoading />;

  return (
    <main className={styles.page}>
      <div className={styles.toolbar}>
        <Button className={styles.withIcon} disabled={!printable} onClick={() => window.print()}>
          <Printer aria-hidden="true" />Imprimir ou salvar em PDF
        </Button>
      </div>
      {report.pieceNotFound
        ? <><h1 className="sr-only">Relatório de preços</h1><p role="status">A peça não foi encontrada neste navegador.</p></>
        : <PrintReport report={report} issuedAt={issuedAt} />}
    </main>
  );
}
