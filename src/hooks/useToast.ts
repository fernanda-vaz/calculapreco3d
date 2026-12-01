'use client';

import { useCallback, useState } from 'react';

/** State of a screen's confirmation message; render it with `<ToastRegion {...toast} />`. */
export function useToast() {
  const [message, setMessage] = useState('');
  const onDismiss = useCallback(() => setMessage(''), []);

  return { message, show: setMessage, onDismiss };
}
