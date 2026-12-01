'use client';

import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { NumberField } from '@/components/ui/NumberField';
import { Select, type SelectOption } from '@/components/ui/Select';
import { CUSTOM_EXTRA_ID, CUSTOM_EXTRA_LABEL, EXTRA_UNIT_LABELS, EXTRAS } from '@/domain/extras';
import type { ExtraGroup } from '@/domain/types';
import type { ExtraDraft } from '@/forms/pieceDraft';
import styles from './calculator.module.css';

const GROUP_LABELS: Record<ExtraGroup, string> = {
  embalagem: 'Embalagem',
  ferragens: 'Ferragens',
  adesivos: 'Adesivos',
  acabamento: 'Acabamento',
};

const GROUPS = Object.keys(GROUP_LABELS) as ExtraGroup[];

type ExtrasPickerProps = {
  items: readonly ExtraDraft[];
  onItemsChange: (items: ExtraDraft[]) => void;
  disabled?: boolean;
  error?: string;
};

/** Adds extra materials to the piece: each one becomes a row with its own quantity and unit cost (RN-11). */
export function ExtrasPicker({ items, onItemsChange, disabled, error }: ExtrasPickerProps) {
  const selectId = useId();
  // Catalog items are added once; a custom material ("Outro") can be added as many times as needed.
  const isTaken = (id: string) => id !== CUSTOM_EXTRA_ID && items.some((item) => item.value === id);
  const available: SelectOption[] = [
    ...GROUPS.map((group) => ({
      label: GROUP_LABELS[group],
      options: EXTRAS.filter((extra) => extra.group === group && !isTaken(extra.id))
        .map(({ id, name }) => ({ value: id, label: name })),
    })).filter(({ options }) => options.length > 0),
    { value: CUSTOM_EXTRA_ID, label: CUSTOM_EXTRA_LABEL },
  ];
  const repeated = (id: string) => items.filter((item) => item.value === id).length > 1;
  const rows = items.map((item, index) => {
    // Rows are identified by position, because the same value can appear more than once.
    const ordinal = items.slice(0, index).filter(({ value }) => value === item.value).length + 1;
    const extra = EXTRAS.find(({ id }) => id === item.value);
    const label = extra?.name ?? (item.value === CUSTOM_EXTRA_ID ? CUSTOM_EXTRA_LABEL : item.value);
    return {
      item,
      index,
      key: `${item.value}:${ordinal}`,
      name: repeated(item.value) ? `${label} ${ordinal}` : label,
      unit: EXTRA_UNIT_LABELS[extra?.unit ?? 'unidade'],
    };
  });

  function update(index: number, fields: Partial<Omit<ExtraDraft, 'value'>>) {
    onItemsChange(items.map((current, position) => position === index ? { ...current, ...fields } : current));
  }

  function remove(index: number) {
    onItemsChange(items.filter((_, position) => position !== index));
    // The button disappears with its row; keep keyboard focus in the field.
    document.getElementById(selectId)?.focus();
  }

  return (
    <div>
      <Select
        id={selectId}
        label="Material"
        options={available}
        placeholder="Adicionar item"
        value=""
        disabled={disabled}
        error={error}
        onChange={(event) => onItemsChange([...items, { value: event.currentTarget.value, quantity: '1', unitCost: '' }])}
      />
      {rows.length > 0 && (
        <ul className={styles.selectedItems}>
          {rows.map(({ item, index, key, name, unit }) => (
            <li key={key} className={styles.selectedItem}>
              <div className={styles.selectedItemHeading}>
                <span>{name}</span>
                <Button variant="secondary" aria-label={`Remover ${name}`} disabled={disabled} onClick={() => remove(index)}>
                  Remover
                </Button>
              </div>
              {item.value === CUSTOM_EXTRA_ID && (
                <label className={styles.customMaterial}>
                  Nome do material
                  <input value={item.customName ?? ''} disabled={disabled} aria-label={`Nome do material de ${name}`}
                    onChange={(event) => update(index, { customName: event.currentTarget.value })} />
                </label>
              )}
              <NumberField label="Quantidade" aria-label={`Quantidade de ${name}`} unit={unit}
                value={item.quantity} disabled={disabled}
                onChange={(event) => update(index, { quantity: event.currentTarget.value })} />
              <NumberField label="Custo unitário" aria-label={`Custo unitário de ${name}`} unit="R$"
                value={item.unitCost} disabled={disabled}
                onChange={(event) => update(index, { unitCost: event.currentTarget.value })} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
