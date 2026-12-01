'use client';

import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';

/** Shown when a screen fails to render. The saved data is not touched. */
export default function ErrorScreen({ reset }: { error: Error; reset: () => void }) {
  return (
    <PageShell title="Algo deu errado">
      <p role="alert">
        Não foi possível mostrar esta tela. Seus parâmetros, canais e peças continuam salvos neste navegador.
      </p>
      <div><Button onClick={reset}>Tentar de novo</Button></div>
    </PageShell>
  );
}
