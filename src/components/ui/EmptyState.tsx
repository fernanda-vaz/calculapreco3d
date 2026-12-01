'use client';

import type { ReactNode } from 'react';
import { Button } from './Button';
import styles from './surfaces.module.css';

type EmptyStateProps = {
  icon: ReactNode;
  message: string;
  actionLabel: string;
  onAction: () => void;
};

export function EmptyState({ icon, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className={styles.emptyState}>
      <span aria-hidden="true">{icon}</span>
      <p>{message}</p>
      <Button onClick={onAction}>{actionLabel}</Button>
    </div>
  );
}
