'use client';

import { Printer } from '@phosphor-icons/react';
import Link from 'next/link';
import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import styles from './report.module.css';

type PrintLinkProps = {
  label?: string;
  /** Limits the report to one saved piece. */
  pieceId?: string;
  disabled?: boolean;
  hint?: string;
};

/** Opens /relatorio, which builds the report from the saved state and calls window.print(). */
export function PrintLink({ label = 'Imprimir ou salvar em PDF', pieceId, disabled = false, hint }: PrintLinkProps) {
  const hintId = useId();
  const describedBy = hint ? hintId : undefined;
  const content = <><Printer aria-hidden="true" />{label}</>;

  return (
    <div className={styles.printAction}>
      {disabled ? (
        <Button variant="secondary" className={styles.withIcon} disabled aria-describedby={describedBy}>{content}</Button>
      ) : (
        <Link className={styles.printLink} aria-describedby={describedBy}
          href={pieceId ? `/relatorio?peca=${encodeURIComponent(pieceId)}` : '/relatorio'}>{content}</Link>
      )}
      {hint && <p id={hintId} className={styles.hint}>{hint}</p>}
    </div>
  );
}
