'use client';

import { useSyncExternalStore } from 'react';
import { appStore } from '@/store/useAppStore';

function serverHasHydrated() {
  return false;
}

/** False until the saved data has been read from the browser; always false while prerendering. */
export function useHydrated(): boolean {
  return useSyncExternalStore(appStore.persist.onFinishHydration, appStore.persist.hasHydrated, serverHasHydrated);
}
