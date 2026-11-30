'use client';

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
  const available = options.flatMap<SelectOption>((option) => {
    if ('options' in option) {
      const remaining = option.options.filter((choice) => !items.some(({ value }) => value === choice.value));
      return remaining.length > 0 ? [{ ...option, options: remaining }] : [];
    }

    return items.some(({ value }) => value === option.value) ? [] : [option];
  });
  const choices = options.flatMap((option) => 'options' in option ? option.options : [option]);

  return (
    <div>
      <Select
        label={label}
        options={available}
        placeholder={available.length ? 'Adicionar item' : 'Todos os itens foram adicionados'}
        value=""
        disabled={disabled || available.length === 0}
        error={error}
        onChange={(event) => onItemsChange([...items, { value: event.currentTarget.value, quantity: '1', unitCost: '' }])}
      />
      {items.length > 0 && (
        <ul className={styles.selectedItems}>
          {items.map((item) => {
            const name = choices.find(({ value }) => value === item.value)?.label ?? item.value;
            const updateItem = (fields: Partial<Omit<MultiSelectItem, 'value'>>) => {
              onItemsChange(items.map((current) => current.value === item.value ? { ...current, ...fields } : current));
            };

            return (
              <li key={item.value} className={styles.selectedItem}>
                <div className={styles.fieldRow}>
                  <span>{name}</span>
                  <Button
                    variant="secondary"
                    aria-label={`Remover ${name}`}
                    disabled={disabled}
                    onClick={() => onItemsChange(items.filter(({ value }) => value !== item.value))}
                  >
                    Remover
                  </Button>
                </div>
                {item.value === customOption && (
                  <label className={styles.customMaterial}>
                    Nome do material
                    <input value={item.customName ?? ''} disabled={disabled}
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
