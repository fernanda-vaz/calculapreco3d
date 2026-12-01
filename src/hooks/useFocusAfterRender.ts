'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Returns a function that runs `focus` once the next render is on screen.
 * For moving keyboard focus to something that only exists, or only becomes invalid, after a state change.
 */
export function useFocusAfterRender(): (focus: () => void) => void {
  const pending = useRef<(() => void) | null>(null);

  useEffect(() => {
    const focus = pending.current;
    pending.current = null;
    focus?.();
  });

  return useCallback((focus) => {
    pending.current = focus;
  }, []);
}
