'use client';

import { useId } from 'react';
import { Button } from './Button';
import { NumberField } from './NumberField';
import { Select, type SelectOption } from './Select';
import styles from './ui.module.css';

export type MultiSelectItem = {
  value: string;
  quantity: string;
  unitCost: string;
  customName?: string;
};

type MultiSelectProps = {
  label: string;
  options: readonly SelectOption[];
  items: readonly MultiSelectItem[];
  onItemsChange: (items: MultiSelectItem[]) => void;
  disabled?: boolean;
  error?: string;
  customOption?: string;
};

export function MultiSelect({ label, options, items, onItemsChange, disabled, error, customOption }: MultiSelectProps) {
  const selectId = useId();
  // Catalog items are added once; the custom option ("Outro") can be added as many times as needed.
  const isTaken = (value: string) => value !== customOption && items.some((item) => item.value === value);
  const available = options.flatMap<SelectOption>((option) => {
    if ('options' in option) {
      const remaining = option.options.filter((choice) => !isTaken(choice.value));
      return remaining.length > 0 ? [{ ...option, options: remaining }] : [];
    }

    return isTaken(option.value) ? [] : [option];
  });
  const choices = options.flatMap((option) => 'options' in option ? option.options : [option]);
  const repeated = (value: string) => items.filter((item) => item.value === value).length > 1;
  const rows = items.map((item, index) => {
    // Rows are identified by position, because the same value can appear more than once.
    const ordinal = items.slice(0, index).filter(({ value }) => value === item.value).length + 1;
    const label = choices.find(({ value }) => value === item.value)?.label ?? item.value;
    return { item, index, key: `${item.value}:${ordinal}`, name: repeated(item.value) ? `${label} ${ordinal}` : label };
  });

  return (
    <div>
      <Select
        id={selectId}
        label={label}
        options={available}
        placeholder={available.length ? 'Adicionar item' : 'Todos os itens foram adicionados'}
        value=""
        disabled={disabled || available.length === 0}
        error={error}
        onChange={(event) => onItemsChange([...items, { value: event.currentTarget.value, quantity: '1', unitCost: '' }])}
      />
      {rows.length > 0 && (
        <ul className={styles.selectedItems}>
          {rows.map(({ item, index, key, name }) => {
            const updateItem = (fields: Partial<Omit<MultiSelectItem, 'value'>>) => {
              onItemsChange(items.map((current, position) => position === index ? { ...current, ...fields } : current));
            };

            return (
              <li key={key} className={styles.selectedItem}>
                <div className={styles.fieldRow}>
                  <span>{name}</span>
                  <Button
                    variant="secondary"
                    aria-label={`Remover ${name}`}
                    disabled={disabled}
                    onClick={() => {
                      onItemsChange(items.filter((_, position) => position !== index));
                      // The button disappears with its row; keep keyboard focus in the field.
                      document.getElementById(selectId)?.focus();
                    }}
                  >
                    Remover
                  </Button>
                </div>
                {item.value === customOption && (
                  <label className={styles.customMaterial}>
                    Nome do material
                    <input value={item.customName ?? ''} disabled={disabled} aria-label={`Nome do material de ${name}`}
                      onChange={(event) => updateItem({ customName: event.currentTarget.value })} />
                  </label>
                )}
                <NumberField
                  label="Quantidade"
                  aria-label={`Quantidade de ${name}`}
                  value={item.quantity}
                  disabled={disabled}
                  onChange={(event) => updateItem({ quantity: event.currentTarget.value })}
                />
                <NumberField
                  label="Custo unitário"
                  aria-label={`Custo unitário de ${name}`}
                  unit="R$"
                  value={item.unitCost}
                  disabled={disabled}
                  onChange={(event) => updateItem({ unitCost: event.currentTarget.value })}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
