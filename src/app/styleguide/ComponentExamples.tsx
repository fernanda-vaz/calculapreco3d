'use client';

import { useState } from 'react';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { MarginField } from '../../components/ui/MarginField';
import { MultiSelect, type MultiSelectItem } from '../../components/ui/MultiSelect';
import { NumberField } from '../../components/ui/NumberField';
import { Pill } from '../../components/ui/Pill';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Select } from '../../components/ui/Select';
import { StatCell } from '../../components/ui/StatCell';
import { Stepper } from '../../components/ui/Stepper';
import { TabBar } from '../../components/ui/TabBar';
import { Toast } from '../../components/ui/Toast';
import styles from './styleguide.module.css';

const extras = [
  { label: 'Ferragens', options: [{ value: 'magnet', label: 'Ímã' }, { value: 'screw', label: 'Parafuso' }] },
  { label: 'Embalagem', options: [{ value: 'box', label: 'Caixa de papelão' }] },
];

const segments = [
  { value: 'exact', label: 'Exato' },
  { value: 'commercial', label: 'Comercial' },
  { value: 'custom', label: 'Personalizado', disabled: true },
];

const guideTabs = [
  { href: '/styleguide', label: 'Guia' },
  { href: '#tokens', label: 'Tokens' },
  { href: '#campos', label: 'Campos' },
  { href: '#componentes', label: 'Componentes' },
];

type Notice = { message: string; tone: 'success' | 'error' };

export function ComponentExamples() {
  const [count, setCount] = useState(0);
  const [mode, setMode] = useState('commercial');
  const [requiredMode, setRequiredMode] = useState('');
  const [requiredMaterial, setRequiredMaterial] = useState('');
  const [items, setItems] = useState<MultiSelectItem[]>([{ value: 'magnet', quantity: '2', unitCost: '1,00' }]);
  const [requiredItems, setRequiredItems] = useState<MultiSelectItem[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  function notify(message: string, tone: Notice['tone'] = 'success') {
    setNotice({ message, tone });
  }

  return (
    <>
      <section id="campos" className={styles.section} aria-labelledby="fields-heading">
        <h2 id="fields-heading">Campos</h2>
        <div className={styles.cards}>
          <GlassCard title="Número e margem">
            <NumberField label="Peso líquido" unit="g" defaultValue="35,5" />
            <NumberField label="Potência" unit="W" value="115" disabled />
            <NumberField label="Horas de impressão" unit="h" defaultValue="0" error="Informe um valor maior que zero." />
            <MarginField />
            <MarginField value="10" />
            <MarginField value="30" disabled />
          </GlassCard>

          <GlassCard title="Seletores">
            <Select label="Material" options={extras} placeholder="Escolher material" />
            <Select label="Material obrigatório" options={extras} placeholder="Escolher material" value={requiredMaterial}
              error={requiredMaterial ? undefined : 'Escolha um material.'}
              onChange={(event) => setRequiredMaterial(event.currentTarget.value)} />
            <Select label="Material fixo" options={extras} defaultValue="box" disabled />
            <MultiSelect label="Materiais extras" options={extras} items={items} onItemsChange={setItems} />
            <MultiSelect label="Extras obrigatórios" options={extras} items={requiredItems} onItemsChange={setRequiredItems}
              error={requiredItems.length ? undefined : 'Escolha pelo menos um material extra.'} />
            <MultiSelect label="Extras indisponíveis" options={extras} items={[]} onItemsChange={() => undefined} disabled />
          </GlassCard>

          <GlassCard title="Contador e segmentos">
            <Stepper label="Trocas de cor" value={count} onValueChange={setCount} max={3} />
            <Stepper label="Trocas fixas" value={2} onValueChange={() => undefined} disabled />
            <div className={styles.stack}>
              <SegmentedControl label="Arredondamento" value={mode} options={segments} onValueChange={setMode} />
              <SegmentedControl label="Arredondamento obrigatório" value={requiredMode} options={segments}
                error={requiredMode ? undefined : 'Selecione um modo.'} onValueChange={setRequiredMode} />
              <SegmentedControl label="Arredondamento fixo" value="exact" options={segments}
                onValueChange={() => undefined} disabled />
            </div>
          </GlassCard>
        </div>
      </section>

      <section id="componentes" className={styles.section} aria-labelledby="components-heading">
        <h2 id="components-heading">Componentes</h2>
        <p>Use Tab para ver o foco e pressione os controles para inspecionar suas respostas.</p>
        <div className={styles.cards}>
          <GlassCard title="Botões e aviso">
            <div className={styles.stack}>
              <Button onClick={() => notify('Peça salva.')}>Salvar peça</Button>
              <Button variant="secondary" onClick={() => notify('Falha ao salvar a peça.', 'error')}>Simular erro</Button>
              <Button variant="secondary" aria-invalid="true" onClick={() => notify('Revise os dados da peça.', 'error')}>
                Revisar peça
              </Button>
              <Button disabled>Salvar indisponível</Button>
            </div>
            <div className={styles.notice}>
              {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
            </div>
          </GlassCard>

          <GlassCard title="Cartão e métricas" variant="strong">
            <dl className={styles.stats}>
              <StatCell label="Filamento" value="R$ 6,00" />
              <StatCell label="Energia" value="R$ 0,42" />
            </dl>
            <div className={styles.pills}>
              <Pill>Faixa aplicada</Pill>
              <Pill tone="positive">+ Lucro</Pill>
              <Pill tone="warning">Margem abaixo do mínimo</Pill>
              <Pill tone="negative">− Prejuízo</Pill>
            </div>
          </GlassCard>

          <GlassCard title="Estado vazio">
            <EmptyState icon="＋" message="Nenhuma peça salva." actionLabel="Criar peça"
              onAction={() => notify('Ação de criar peça executada.')} />
          </GlassCard>
        </div>
      </section>

      <section id="navegacao" className={styles.section} aria-labelledby="navigation-heading">
        <h2 id="navigation-heading">Navegação</h2>
        <div className={styles.cards}>
          <GlassCard title="Painel inferior">
            <p className={styles.help}>No painel, use Tab para circular entre os controles e Esc para fechar.</p>
            <Button onClick={() => setSheetOpen(true)}>Abrir painel</Button>
            <BottomSheet title="Editar parâmetros" open={sheetOpen} onClose={() => setSheetOpen(false)}>
              <NumberField label="Potência" unit="W" defaultValue="115" />
              <div className={styles.sheetAction}>
                <Button onClick={() => { setSheetOpen(false); notify('Parâmetros salvos.'); }}>Salvar parâmetros</Button>
              </div>
            </BottomSheet>
          </GlassCard>

          <GlassCard title="Barra de navegação">
            <div className={styles.navigation}>
              <TabBar items={guideTabs} />
            </div>
          </GlassCard>
        </div>
      </section>
    </>
  );
}
