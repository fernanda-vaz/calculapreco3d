import type { ReactNode } from 'react';
import styles from './ui.module.css';

export function StatCell({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={styles.statCell}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
