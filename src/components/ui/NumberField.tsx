'use client';

import { useId, type ComponentPropsWithoutRef } from 'react';
import styles from './fields.module.css';

type NumberFieldProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'children'> & {
  label: string;
  unit?: string;
  hint?: string;
  error?: string;
};

export function NumberField({
  label, unit, hint, error, id, inputMode = 'decimal', 'aria-describedby': description, ...props
}: NumberFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const unitId = unit ? `${inputId}-unit` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [description, unitId, hintId, errorId].filter(Boolean).join(' ');
  const invalid = props['aria-invalid'];
  const hasError = Boolean(error) || (invalid !== undefined && invalid !== false && invalid !== 'false');

  return (
    <div className={styles.field}>
      <div className={styles.fieldRow}>
        <label htmlFor={inputId}>{label}</label>
        <div className={styles.numberInput} data-invalid={hasError || undefined}>
          <input
            {...props}
            id={inputId}
            type="text"
            inputMode={inputMode}
            aria-invalid={error ? true : props['aria-invalid']}
            aria-describedby={describedBy || undefined}
          />
          {unit && <span className={styles.unit} id={unitId}>{unit}</span>}
        </div>
      </div>
      {hint && <p className={styles.hint} id={hintId}>{hint}</p>}
{/* Always in the tree, so an error that appears while typing is announced. */}
      <div aria-live="polite">{error && <p className={styles.error} id={errorId}>{error}</p>}</div>
    </div>
  );
}
