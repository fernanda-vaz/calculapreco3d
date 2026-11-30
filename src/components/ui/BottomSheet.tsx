'use client';

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from './Button';
import styles from './navigation.module.css';

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

function keepTabInside(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== 'Tab' || event.defaultPrevented) return;

  const dialog = event.currentTarget;
  const candidates = Array.from(dialog.querySelectorAll<HTMLElement>(
    'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]',
  )).filter((element) =>
    element.tabIndex >= 0 &&
    !element.matches(':disabled') &&
    !element.closest('[inert], [hidden]'),
  );
  const focusable = candidates.filter((element) => {
    if (!(element instanceof HTMLInputElement) || element.type !== 'radio' || !element.name || element.checked) {
      return true;
    }

    return !candidates.some((candidate) =>
      candidate instanceof HTMLInputElement && candidate.type === 'radio' &&
      candidate.name === element.name && candidate.form === element.form && candidate.checked,
    );
  });
  const [first] = focusable;
  const last = focusable.at(-1);
  const active = event.target;

  if (event.shiftKey && (active === first || active === dialog)) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && (active === last || active === dialog)) {
    event.preventDefault();
    first?.focus();
  }
}

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      dialog.querySelector('button')?.focus();
    }

    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={styles.sheet}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (event.currentTarget.open) return;
        opener.current?.focus();
        opener.current = null;
        if (open) onClose();
      }}
      onKeyDown={keepTabInside}
    >
      <div className={`glass ${styles.sheetSurface}`}>
        <header className={styles.sheetHeader}>
          <h2 id={titleId}>{title}</h2>
          <Button variant="secondary" onClick={onClose}>Fechar</Button>
        </header>
        <div className={styles.sheetContent}>{children}</div>
      </div>
    </dialog>
  );
}
