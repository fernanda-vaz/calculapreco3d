import type { ReactNode, Ref } from 'react';
import styles from './page.module.css';

type PageShellProps = {
  title: string;
  /** Lets a screen move keyboard focus to its title. */
  titleRef?: Ref<HTMLHeadingElement>;
  /** Buttons and notes shown centered under the title. */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** The frame every screen shares: the page column and the centered title with its actions. */
export function PageShell({ title, titleRef, actions, className, children }: PageShellProps) {
  return (
    <main className={[styles.page, className].filter(Boolean).join(' ')}>
      <header className={styles.header}>
        <h1 className="page-title" ref={titleRef} tabIndex={titleRef ? -1 : undefined}>{title}</h1>
        {actions}
      </header>
      {children}
    </main>
  );
}
