'use client';

import { ToastRegion } from '@/components/ui/ToastRegion';
import { useAppStore, type StorageWarning } from '@/store/useAppStore';

const MESSAGES: Record<StorageWarning, string> = {
  unavailable: 'O armazenamento do navegador está indisponível.',
  corrupted: 'Os dados salvos estavam corrompidos. Os valores padrão foram restaurados.',
};

/** Tells the user when the saved data could not be read. */
export function StorageNotice() {
  const warning = useAppStore((state) => state.storageWarning);
  const dismiss = useAppStore((state) => state.dismissStorageWarning);

  return <ToastRegion message={warning ? MESSAGES[warning] : ''} tone="error" onDismiss={dismiss} />;
}
