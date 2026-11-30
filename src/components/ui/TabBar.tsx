'use client';

import { Calculator, Cube, SlidersHorizontal, Storefront, type Icon } from '@phosphor-icons/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './navigation.module.css';

type Tab = { href: string; label: string; icon?: Icon };

const tabs: readonly Tab[] = [
  { href: '/', label: 'Calcular', icon: Calculator },
  { href: '/pecas', label: 'Peças', icon: Cube },
  { href: '/canais', label: 'Canais', icon: Storefront },
  { href: '/parametros', label: 'Parâmetros', icon: SlidersHorizontal },
];

export function TabBar({ items = tabs }: { items?: readonly Tab[] } = {}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegação principal" className={`glass ${styles.tabBar}`}>
      {items.map(({ href, label, icon: TabIcon }) => {
        const active = !href.includes('#') &&
          (pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`)));

        return (
          <Link key={href} href={href} className={styles.tabLink} aria-current={active ? 'page' : undefined}>
            {TabIcon && (
              <span className={styles.tabIcon} aria-hidden="true">
                <TabIcon weight={active ? 'fill' : 'regular'} />
              </span>
            )}
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
