'use client';

import { useId } from 'react';
import { stepInteger } from '@/forms/numberInput';
import { Button } from './Button';
import styles from './fields.module.css';

type StepperProps = {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
};

export function Stepper({ label, value, onValueChange, min = 0, max = Infinity, disabled }: StepperProps) {
  const groupId = useId();

  return (
    <div className={`${styles.field} ${styles.fieldRow}`} role="group" aria-labelledby={groupId}>
      <span id={groupId}>{label}</span>
      <div className={styles.stepper}>
        <Button
          variant="secondary"
          className={styles.stepButton}
          aria-label={`Diminuir ${label.toLowerCase()}`}
          disabled={disabled || value <= min}
          onClick={() => onValueChange(stepInteger(value, -1, min, max))}
        >
          −
        </Button>
        <output key={value} aria-labelledby={groupId}>{value}</output>
        <Button
          variant="secondary"
          className={styles.stepButton}
          aria-label={`Aumentar ${label.toLowerCase()}`}
          disabled={disabled || value >= max}
          onClick={() => onValueChange(stepInteger(value, 1, min, max))}
        >
          +
        </Button>
      </div>
    </div>
  );
}
