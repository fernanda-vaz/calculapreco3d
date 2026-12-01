'use client';

import { useId, type ComponentPropsWithoutRef } from 'react';
import styles from './fields.module.css';

type SelectItem = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectOption = SelectItem | { label: string; options: readonly SelectItem[] };

type SelectProps = Omit<ComponentPropsWithoutRef<'select'>, 'children' | 'multiple'> & {
  label: string;
  options: readonly SelectOption[];
  placeholder?: string;
  error?: string;
};

function renderOption({ value, label, disabled }: SelectItem) {
  return <option key={value} value={value} disabled={disabled}>{label}</option>;
}

export function Select({
  label, options, placeholder, error, id, 'aria-describedby': description, ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [description, errorId].filter(Boolean).join(' ');

  return (
    <div className={styles.field}>
      <div className={styles.fieldRow}>
        <label htmlFor={selectId}>{label}</label>
        <div className={styles.selectControl}>
          <select
            {...props}
            id={selectId}
            className={[styles.select, props.className].filter(Boolean).join(' ')}
            defaultValue={props.defaultValue ?? (props.value === undefined && placeholder ? '' : undefined)}
            aria-invalid={error ? true : props['aria-invalid']}
            aria-describedby={describedBy || undefined}
          >
            {placeholder && <option value="" disabled>{placeholder}</option>}
            {options.map((option) => 'options' in option
              ? <optgroup key={option.label} label={option.label}>{option.options.map(renderOption)}</optgroup>
              : renderOption(option))}
          </select>
        </div>
      </div>
{/* Always in the tree, so an error that appears while typing is announced. */}
      <div aria-live="polite">{error && <p id={errorId} className={styles.error}>{error}</p>}</div>
    </div>
  );
}
