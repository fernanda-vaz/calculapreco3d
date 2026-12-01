'use client';

import { ChatCircleText } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import styles from './feedback.module.css';

function goToFeedback() {
  const section = document.getElementById('feedback');
  if (!section) return;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  const firstField = section.querySelector<HTMLElement>('input:checked')
    ?? section.querySelector<HTMLElement>('input, textarea');
  firstField?.focus({ preventScroll: true });
}

export function FeedbackButton() {
  return (
    <div className={styles.topBar}>
      <Button variant="secondary" className={styles.topButton} onClick={goToFeedback}>
        <ChatCircleText aria-hidden="true" />
        Enviar feedback
      </Button>
    </div>
  );
}
