'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { NumberField } from '../../components/ui/NumberField';
import { Select } from '../../components/ui/Select';
import { parseChannelDraft, type ChannelDraft, type TierDraft } from '../../domain/channelDraft';
import type { Channel } from '../../domain/types';
import { channelSchema } from '../../store/schema';
import styles from './channels.module.css';

type ChannelEditorProps = {
  initial: ChannelDraft;
  onSave: (channel: Channel) => void;
};

const tierFields = [
  { key: 'minPrice', label: 'Preço inicial', unit: 'R$', required: true },
  { key: 'maxPrice', label: 'Preço final', unit: 'R$', required: false },
  { key: 'commission', label: 'Comissão', unit: '%', required: true },
  { key: 'fixedFee', label: 'Taxa fixa', unit: 'R$', required: true },
] as const;

const channelKinds = [
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'presencial', label: 'Presencial' },
];

export function ChannelEditor({ initial, onSave }: ChannelEditorProps) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string>();

  function updateTier(id: string, key: keyof Omit<TierDraft, 'id'>, value: string) {
    setDraft((current) => ({
      ...current,
      tiers: current.tiers.map((tier) => tier.id === id ? { ...tier, [key]: value } : tier),
    }));
    setError(undefined);
  }

  function addTier() {
    const tier = { id: crypto.randomUUID(), minPrice: '', maxPrice: '', commission: '0', fixedFee: '0' };
    setDraft((current) => ({ ...current, tiers: [...current.tiers, tier] }));
    setError(undefined);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = channelSchema.safeParse(parseChannelDraft(draft));
    if (!result.success) {
      const issue = result.error.issues[0];
      if (issue.path[0] === 'name') {
        setError('Informe o nome do canal.');
      } else if (issue.path[0] === 'tiers' && issue.path.length === 1) {
        setError('As faixas devem começar em R$ 0,00, seguir em ordem sem lacunas ou sobreposições e terminar com uma faixa sem teto.');
      } else {
        setError('Revise os valores das faixas. A comissão deve ser de 0% a menos de 100%, e os preços e as taxas fixas devem ser não negativos.');
      }
      return;
    }
    onSave(result.data);
  }

  return (
    <form className={styles.form} noValidate onSubmit={save}>
      <label className={styles.name}>
        Nome do canal
        <input required value={draft.name} onChange={(event) => {
          setDraft({ ...draft, name: event.currentTarget.value });
          setError(undefined);
        }} />
      </label>
      <Select label="Tipo de canal" options={channelKinds} value={draft.kind}
        onChange={(event) => {
          const kind = event.currentTarget.value;
          if (kind === 'marketplace' || kind === 'presencial') setDraft({ ...draft, kind });
        }} />
      <p className={styles.help}>Deixe o preço final da última faixa vazio para aplicar as taxas sem teto.</p>
      {draft.tiers.map((tier, index) => (
        <fieldset key={tier.id} className={styles.tier}>
          <legend>Faixa {index + 1}</legend>
          {tierFields.map(({ key, label, unit, required }) => (
            <NumberField key={key} label={label} unit={unit} required={required} value={tier[key]}
              onChange={(event) => updateTier(tier.id, key, event.currentTarget.value)} />
          ))}
          {draft.tiers.length > 1 && (
            <Button variant="secondary" aria-label={`Remover faixa ${index + 1}`} onClick={() => {
              setDraft((current) => ({ ...current, tiers: current.tiers.filter(({ id }) => id !== tier.id) }));
              setError(undefined);
            }}>Remover faixa</Button>
          )}
        </fieldset>
      ))}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <Button variant="secondary" onClick={addTier}>Adicionar faixa</Button>
        <Button type="submit">Salvar canal</Button>
      </div>
    </form>
  );
}
