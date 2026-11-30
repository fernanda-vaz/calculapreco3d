'use client';

import Link from 'next/link';
import { useState } from 'react';
import { draftFromPiece, evaluatePiece, numericFieldError, type PieceDraft } from '../../domain/calculator';
import { EXTRAS } from '../../domain/extras';
import { DEFAULT_MARGIN_PERCENT } from '../../domain/fieldValues';
import { PRINTERS } from '../../domain/printers';
import { isSavedPieceCurrent } from '../../domain/report';
import type { Piece } from '../../domain/types';
import { pieceSchema } from '../../store/schema';
import { appStore, useAppStore } from '../../store/useAppStore';
import { GlassCard } from '../ui/GlassCard';
import { MarginField } from '../ui/MarginField';
import { MultiSelect } from '../ui/MultiSelect';
import type { SelectOption } from '../ui/Select';
import { NumberField } from '../ui/NumberField';
import { PrintLink } from '../report/PrintLink';
import { Stepper } from '../ui/Stepper';
import { Toast } from '../ui/Toast';
import { ChannelCard, CostBreakdownBar, PriceHero } from './Results';
import { PriceSimulation } from './PriceSimulation';
import styles from './calculator.module.css';

const extraOptions: SelectOption[] = [
  ['embalagem', 'Embalagem'],
  ['ferragens', 'Ferragens'],
  ['adesivos', 'Adesivos'],
  ['acabamento', 'Acabamento'],
].map(([group, label]) => ({
  label,
  options: EXTRAS.filter((item) => item.group === group).map(({ id, name }) => ({ value: id, label: name })),
}));
extraOptions.push({ value: 'outro', label: 'Outro' });

const emptyDraft: PieceDraft = {
  printHours: '',
  netWeightG: '',
  colorSwaps: 0,
  postProcessMin: '0',
  filamentPricePerKg: '',
  margin: DEFAULT_MARGIN_PERCENT,
  extras: [],
};

export function Calculator({ initialPiece }: { initialPiece?: Piece } = {}) {
  const params = useAppStore((state) => state.params);
  const channels = useAppStore((state) => state.channels);
  const [draft, setDraft] = useState(() => initialPiece ? draftFromPiece(initialPiece) : emptyDraft);
  const [name, setName] = useState(initialPiece?.name ?? '');
  const [channelId, setChannelId] = useState(initialPiece?.preferredChannelId);
  const [savedId, setSavedId] = useState(initialPiece?.id);
  const [notice, setNotice] = useState(false);
  const savedPiece = useAppStore((state) => state.pieces.find((item) => item.id === savedId));

  const taxRate = initialPiece?.taxRate ?? params.defaultTaxRate;
  const result = evaluatePiece(draft, { ...params, defaultTaxRate: taxRate }, PRINTERS, channels);
  const quote = result.status === 'ready'
    ? result.quotes.find(({ channel }) => channel.id === channelId) ?? result.quotes[0]
    : undefined;
  // The report is built from the saved piece, so printing waits until it matches the screen.
  const canPrint = result.status === 'ready' &&
    isSavedPieceCurrent(savedPiece, { ...result.piece, name, preferredChannelId: quote?.channel.id });

  function update<K extends keyof PieceDraft>(field: K, value: PieceDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function savePiece() {
    if (result.status !== 'ready' || !quote) return;
    const saved = pieceSchema.safeParse({
      ...result.piece,
      name,
      id: savedId ?? crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
      preferredChannelId: quote.channel.id,
    });
    if (!saved.success) return;

    appStore.getState().savePiece(saved.data);
    setSavedId(saved.data.id);
    setNotice(true);
  }

  return (
    <main className={`${styles.page} ${styles.split}`}>
      <header className={styles.header}>
        <h1>Calcula preço 3D</h1>
      </header>

      {result.status === 'missing-params' && (
        <div className={styles.warning} role="status">
          Preencha os parâmetros de impressão para ver os preços. <Link href="/parametros">Configurar parâmetros</Link>
        </div>
      )}

      <div className={styles.fields}>
        <GlassCard title="Dados da peça">
          <label className={styles.name}>
            Nome da peça
            <input value={name} onChange={(event) => setName(event.currentTarget.value)} placeholder="Topper de bolo" />
          </label>
          <NumberField label="Tempo de impressão" unit="h" value={draft.printHours}
            error={numericFieldError(draft.printHours, 'positive')} onChange={(event) => update('printHours', event.currentTarget.value)} />
          <NumberField label="Peso líquido" unit="g" value={draft.netWeightG}
            error={numericFieldError(draft.netWeightG, 'positive')} onChange={(event) => update('netWeightG', event.currentTarget.value)} />
          <Stepper label="Trocas de cor" value={draft.colorSwaps} onValueChange={(value) => update('colorSwaps', value)} />
          <NumberField label="Pós-processamento" unit="min" value={draft.postProcessMin}
            error={numericFieldError(draft.postProcessMin, 'nonnegative')} onChange={(event) => update('postProcessMin', event.currentTarget.value)} />
          <NumberField label="Filamento da peça" unit="R$/kg" hint="Opcional. Quando vazio, usa o valor dos parâmetros."
            value={draft.filamentPricePerKg} error={numericFieldError(draft.filamentPricePerKg, 'nonnegative')}
            onChange={(event) => update('filamentPricePerKg', event.currentTarget.value)} />
          <MarginField value={draft.margin} onValueChange={(value) => update('margin', value)} />
        </GlassCard>

        <GlassCard title="Materiais extras">
          <MultiSelect label="Material" options={extraOptions} items={draft.extras} customOption="outro"
            onItemsChange={(items) => update('extras', items)}
            error={result.status === 'invalid-extras' ? 'Informe nome, quantidade e custo dos materiais adicionados.' : undefined} />
        </GlassCard>
      </div>

      <div className={styles.results}>
        {taxRate === 0 && (
          <p className={styles.warning}>Imposto sobre a venda não considerado neste cálculo</p>
        )}

        {result.status === 'missing-piece' && <p className={styles.detail}>Informe o tempo e o peso da peça para ver os preços.</p>}
        {result.status === 'ready' && (
          <>
            {quote && <PriceHero quote={quote} canSave={Boolean(name.trim()) && Number.isFinite(result.piece.margin)} onSave={savePiece} />}
            {quote && !name.trim() && <p className={styles.detail}>Dê um nome à peça para salvá-la.</p>}
            <GlassCard title="Preços por canal">
              {result.quotes.length === 0 ? <p>Nenhum canal de venda ativo.</p> : (
                <ul className={styles.channels}>
                  {result.quotes.map((item) => (
                    <li key={item.channel.id}>
                      <ChannelCard quote={item} selected={item.channel.id === quote?.channel.id}
                        onSelect={() => setChannelId(item.channel.id)} />
                    </li>
                  ))}
                </ul>
              )}
            </GlassCard>
            <PriceSimulation cost={result.cost.totalCost} channels={channels} taxRate={taxRate} />
            <CostBreakdownBar cost={result.cost} />
            <PrintLink label="Imprimir esta peça" pieceId={savedId} disabled={!canPrint}
              hint={canPrint ? undefined : 'Salve a peça para imprimir: o relatório usa os dados salvos.'} />
          </>
        )}
      </div>

      {notice && <div className={styles.notice}><Toast message="Peça salva." onDismiss={() => setNotice(false)} /></div>}
    </main>
  );
}
