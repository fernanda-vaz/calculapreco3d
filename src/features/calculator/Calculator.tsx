'use client';

import { Plus } from '@phosphor-icons/react';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { Detail, MissingParamsNotice, TAX_NOT_CONSIDERED, Warning } from '@/components/layout/Notice';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { NumberField } from '@/components/ui/NumberField';
import { Stepper } from '@/components/ui/Stepper';
import { ToastRegion } from '@/components/ui/ToastRegion';
import type { Piece } from '@/domain/types';
import { PrintLink } from '@/features/report/PrintLink';
import { numericFieldError } from '@/forms/numberInput';
import { useToast } from '@/hooks/useToast';
import { ChannelCard } from './ChannelCard';
import { CostBreakdownBar } from './CostBreakdownBar';
import { ExtrasPicker } from './ExtrasPicker';
import { MarginField } from './MarginField';
import { PriceHero } from './PriceHero';
import { PriceSimulation } from './PriceSimulation';
import { usePieceDraft } from './usePieceDraft';
import styles from './calculator.module.css';

export function Calculator({ initialPiece }: { initialPiece?: Piece } = {}) {
  const piece = usePieceDraft(initialPiece);
  const toast = useToast();
  const router = useRouter();
  const nameInput = useRef<HTMLInputElement>(null);
  const { draft, result, quote } = piece;

  function savePiece() {
    if (piece.save()) toast.show('Peça salva.');
  }

  function startNewPiece() {
    piece.reset();
    toast.onDismiss();
    // A piece opened from Peças lives in the URL; leaving it remounts a blank calculator.
    if (initialPiece) router.push('/');
    else nameInput.current?.focus();
  }

  return (
    <PageShell title="Calcula preço 3D" className={styles.split} actions={
      <Button variant="secondary" className={styles.newPiece} onClick={startNewPiece}>
        <Plus aria-hidden="true" />Nova peça
      </Button>
    }>
      {result.status === 'missing-params' && <MissingParamsNotice />}

      <div className={styles.fields}>
        <GlassCard title="Dados da peça">
          <label className={styles.name}>
            Nome da peça
            <input ref={nameInput} value={piece.name} placeholder="Topper de bolo"
              onChange={(event) => piece.setName(event.currentTarget.value)} />
          </label>
          <NumberField label="Tempo de impressão" unit="h" value={draft.printHours}
            error={numericFieldError(draft.printHours, 'positive')}
            onChange={(event) => piece.setField('printHours', event.currentTarget.value)} />
          <NumberField label="Peso líquido" unit="g" value={draft.netWeightG}
            error={numericFieldError(draft.netWeightG, 'positive')}
            onChange={(event) => piece.setField('netWeightG', event.currentTarget.value)} />
          <Stepper label="Trocas de cor" value={draft.colorSwaps}
            onValueChange={(value) => piece.setField('colorSwaps', value)} />
          <NumberField label="Pós-processamento" unit="min" value={draft.postProcessMin}
            error={numericFieldError(draft.postProcessMin, 'nonnegative')}
            onChange={(event) => piece.setField('postProcessMin', event.currentTarget.value)} />
          <NumberField label="Filamento da peça" unit="R$/kg" hint="Opcional. Quando vazio, usa o valor dos parâmetros."
            value={draft.filamentPricePerKg} error={numericFieldError(draft.filamentPricePerKg, 'nonnegative')}
            onChange={(event) => piece.setField('filamentPricePerKg', event.currentTarget.value)} />
          <MarginField value={draft.margin} onValueChange={(value) => piece.setField('margin', value)} />
        </GlassCard>

        <GlassCard title="Materiais extras">
          <ExtrasPicker items={draft.extras} onItemsChange={(items) => piece.setField('extras', items)}
            error={result.status === 'invalid-extras' ? 'Informe nome, quantidade e custo dos materiais adicionados.' : undefined} />
        </GlassCard>
      </div>

      <div className={styles.results}>
        {piece.taxRate === 0 && <Warning>{TAX_NOT_CONSIDERED}</Warning>}

        {result.status === 'missing-piece' && <Detail>Informe o tempo e o peso da peça para ver os preços.</Detail>}
        {result.status === 'ready' && (
          <>
            {quote && <PriceHero quote={quote} canSave={piece.canSave} onSave={savePiece} />}
            {quote && !piece.name.trim() && <Detail>Dê um nome à peça para salvá-la.</Detail>}
            <GlassCard title="Preços por canal">
              {result.quotes.length === 0 ? <p>Nenhum canal de venda ativo.</p> : (
                <ul className={styles.channels}>
                  {result.quotes.map((item) => (
                    <li key={item.channel.id}>
                      <ChannelCard quote={item} selected={item.channel.id === quote?.channel.id}
                        onSelect={() => piece.selectChannel(item.channel.id)} />
                    </li>
                  ))}
                </ul>
              )}
            </GlassCard>
            <PriceSimulation cost={result.cost.totalCost} channels={piece.channels} taxRate={piece.taxRate} />
            <CostBreakdownBar cost={result.cost} />
            <PrintLink label="Imprimir esta peça" pieceId={piece.savedId} disabled={!piece.canPrint}
              hint={piece.canPrint ? undefined : 'Salve a peça para imprimir: o relatório usa os dados salvos.'} />
          </>
        )}
      </div>

      <ToastRegion {...toast} />
    </PageShell>
  );
}
