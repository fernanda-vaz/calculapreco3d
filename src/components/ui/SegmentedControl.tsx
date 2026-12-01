'use client';

import { useId } from 'react';
import styles from './fields.module.css';

type SegmentedControlProps = {
  label: string;
  name?: string;
  value: string;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  onValueChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
};

export function SegmentedControl({
  label, name, value, options, onValueChange, disabled, error,
}: SegmentedControlProps) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;

  return (
    <fieldset className={styles.segmentedField} disabled={disabled} aria-describedby={errorId}>
      <legend>{label}</legend>
      <div className={styles.segments} data-invalid={error ? true : undefined}>
        {options.map((option) => (
          <label className={styles.segment} key={option.value}>
            <input
              className="sr-only"
              type="radio"
              name={name ?? id}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              aria-describedby={errorId}
              onChange={() => onValueChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
{/* Always in the tree, so an error that appears while typing is announced. */}
      <div aria-live="polite">{error && <p id={errorId} className={styles.error}>{error}</p>}</div>
    </fieldset>
  );
}
