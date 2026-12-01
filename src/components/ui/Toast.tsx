'use client';

import { useEffect, useEffectEvent } from 'react';
import styles from './surfaces.module.css';

type ToastProps = {
  message: string;
  tone?: 'success' | 'error';
  onDismiss: () => void;
};

export function Toast({ message, tone = 'success', onDismiss }: ToastProps) {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(), 3000);
    return () => window.clearTimeout(timer);
  }, [message, tone]);

  return (
    <div className={`glass ${styles.toast}`} role={tone === 'error' ? 'alert' : 'status'} data-tone={tone}>
      {message}
    </div>
  );
}
