'use client';

import { useEffect } from 'react';
import { appStore } from '@/store/useAppStore';

/** Reads the saved data from the browser once, after the first render. Renders nothing. */
export function StoreHydrator() {
  useEffect(() => {
    if (!appStore.persist.hasHydrated()) void appStore.persist.rehydrate();
  }, []);

  return null;
}
