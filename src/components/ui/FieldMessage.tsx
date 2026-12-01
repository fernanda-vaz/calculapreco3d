import type { ReactNode } from 'react';
import styles from './fields.module.css';

type FieldMessageProps = { id?: string; children: ReactNode };

/** Supporting text under a field. */
export function FieldHint({ id, children }: FieldMessageProps) {
  return <p id={id} className={styles.hint}>{children}</p>;
}

/** Validation or failure message; `role="alert"` when it does not belong to a field that describes it. */
export function FieldError({ id, role, children }: FieldMessageProps & { role?: 'alert' }) {
  return <p id={id} role={role} className={styles.error}>{children}</p>;
}
