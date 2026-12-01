import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './page.module.css';

/** A warning that changes how the screen should be read, such as the tax notice (RN-14). */
export function Warning({ role, children }: { role?: 'status'; children: ReactNode }) {
  return <div className={styles.warning} role={role}>{children}</div>;
}

/** Secondary text that explains what is on screen. */
export function Detail({ children }: { children: ReactNode }) {
  return <p className={styles.detail}>{children}</p>;
}

/** Shown instead of prices while a required parameter is empty (section 4.1). */
export function MissingParamsNotice() {
  return (
    <Warning role="status">
      Preencha os parâmetros de impressão para ver os preços. <Link href="/parametros">Configurar parâmetros</Link>
    </Warning>
  );
}

export const TAX_NOT_CONSIDERED = 'Imposto sobre a venda não considerado neste cálculo';
