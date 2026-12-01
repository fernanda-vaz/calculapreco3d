import type { Metadata } from 'next';
import { ComponentExamples } from './ComponentExamples';
import { TokenExamples } from './TokenExamples';
import styles from './styleguide.module.css';

export const metadata: Metadata = {
  title: 'Guia de estilos',
};

export default function StyleguidePage() {
  return (
    <main className={styles.page}>
      <header className={styles.intro}>
        <h1 className="page-title">Guia de estilos</h1>
        <nav aria-label="Seções do guia" className={styles.index}>
          <a href="#tokens">Tokens</a>
          <a href="#campos">Campos</a>
          <a href="#componentes">Componentes</a>
          <a href="#navegacao">Navegação</a>
        </nav>
      </header>
      <TokenExamples />
      <ComponentExamples />
    </main>
  );
}
