'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './navigation.module.css';

const tabs = [
  { href: '/', label: 'Calcular' },
  { href: '/pecas', label: 'Peças' },
  { href: '/canais', label: 'Canais' },
  { href: '/parametros', label: 'Parâmetros' },
];

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegação principal" className={`glass ${styles.tabBar}`}>
      {tabs.map(({ href, label }) => {
        const active = pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`));

        return (
          <Link key={href} href={href} className={styles.tabLink} aria-current={active ? 'page' : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
