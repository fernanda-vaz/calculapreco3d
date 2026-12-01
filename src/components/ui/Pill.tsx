import type { ReactNode } from 'react';
import styles from './surfaces.module.css';

type PillProps = {
  tone?: 'neutral' | 'positive' | 'warning' | 'negative';
  children: ReactNode;
};

export function Pill({ tone = 'neutral', children }: PillProps) {
  return <span className={styles.pill} data-tone={tone}>{children}</span>;
}
