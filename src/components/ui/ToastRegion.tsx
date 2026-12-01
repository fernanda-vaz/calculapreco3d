'use client';

import { Toast } from './Toast';
import styles from './surfaces.module.css';

type ToastRegionProps = {
  /** Nothing is rendered while the message is empty. */
  message: string;
  tone?: 'success' | 'error';
  onDismiss: () => void;
};

/** A Toast floating above the TabBar, the same way on every screen. */
export function ToastRegion({ message, tone, onDismiss }: ToastRegionProps) {
  if (!message) return null;

  return (
    <div className={styles.toastRegion}>
      <Toast message={message} tone={tone} onDismiss={onDismiss} />
    </div>
  );
}
