'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './navigation.module.css';

type Tab = { href: string; label: string };

const tabs: readonly Tab[] = [
  { href: '/', label: 'Calcular' },
  { href: '/pecas', label: 'Peças' },
  { href: '/canais', label: 'Canais' },
  { href: '/parametros', label: 'Parâmetros' },
];

export function TabBar({ items = tabs }: { items?: readonly Tab[] } = {}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegação principal" className={`glass ${styles.tabBar}`}>
      {items.map(({ href, label }) => {
        const active = !href.includes('#') &&
          (pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`)));

        return (
          <Link key={href} href={href} className={styles.tabLink} aria-current={active ? 'page' : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
