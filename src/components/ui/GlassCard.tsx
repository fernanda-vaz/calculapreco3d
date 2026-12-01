import type { ReactNode } from 'react';
import styles from './surfaces.module.css';

type GlassCardProps = {
  title?: string;
  variant?: 'default' | 'strong';
  children: ReactNode;
};

export function GlassCard({ title, variant = 'default', children }: GlassCardProps) {
  return (
    <section className={variant === 'strong' ? `glass ${styles.card} ${styles.strongCard}` : `glass ${styles.card}`}>
      {title && <h2 className={styles.cardTitle}><span aria-hidden="true">[ </span>{title}<span aria-hidden="true"> ]</span></h2>}
      {children}
    </section>
  );
}
