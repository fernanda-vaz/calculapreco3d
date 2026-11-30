'use client';

import { useId } from 'react';
import { stepInteger } from '../../domain/fieldValues';
import { Button } from './Button';
import styles from './ui.module.css';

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
          aria-label={`Diminuir ${label.toLowerCase()}`}
          disabled={disabled || value <= min}
          onClick={() => onValueChange(stepInteger(value, -1, min, max))}
        >
          −
        </Button>
        <output aria-labelledby={groupId}>{value}</output>
        <Button
          variant="secondary"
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
