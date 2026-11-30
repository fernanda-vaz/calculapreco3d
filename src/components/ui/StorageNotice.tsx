'use client';

import { useEffect } from 'react';
import { appStore, useAppStore } from '../../store/useAppStore';
import { Toast } from './Toast';
import styles from './ui.module.css';

export function StorageNotice() {
  const warning = useAppStore((state) => state.storageWarning);
  const dismiss = useAppStore((state) => state.dismissStorageWarning);

  useEffect(() => {
    if (!appStore.persist.hasHydrated()) void appStore.persist.rehydrate();
  }, []);

  if (!warning) return null;

  return (
    <div className={styles.storageNotice}>
      <Toast message={warning} tone="error" onDismiss={dismiss} />
    </div>
  );
}
