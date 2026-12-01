'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useFocusAfterRender } from '@/hooks/useFocusAfterRender';
import {
  FEEDBACK_TYPES, feedbackEndpoint, parseFeedback, sendFeedback, type FeedbackErrors,
} from './feedback';

const DEFAULT_TYPE = FEEDBACK_TYPES[0].value;
const NOT_CONFIGURED = 'O envio de feedback não está disponível no momento. Tente de novo mais tarde.';
const SEND_FAILED = 'Não foi possível enviar. Confira sua conexão e tente de novo.';

/** State and submission of the feedback form. What was typed is only cleared after a successful send. */
export function useFeedbackForm() {
  const form = useRef<HTMLFormElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<string>(DEFAULT_TYPE);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FeedbackErrors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const focusAfterRender = useFocusAfterRender();

  function finish() {
    setType(DEFAULT_TYPE);
    setMessage('');
    setEmail('');
    if (honeypot.current) honeypot.current.value = '';
    setSent(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setFailure('');
    setSent(false);

    const parsed = parseFeedback({ type, message, email });
    setErrors(parsed.ok ? {} : parsed.errors);
    if (!parsed.ok) {
      // Focus goes to the first invalid field, which reads its error.
      focusAfterRender(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    // A filled trap means a bot: look successful without sending anything.
    if (honeypot.current?.value) return finish();

    const endpoint = feedbackEndpoint(process.env.NEXT_PUBLIC_FORMSPARK_FORM_ID);
    if (!endpoint) return setFailure(NOT_CONFIGURED);

    setSending(true);
    const ok = await sendFeedback(endpoint, parsed.body);
    setSending(false);
    if (ok) finish();
    else setFailure(SEND_FAILED);
  }

  return {
    form, honeypot, type, message, email, errors, failure, sending, sent,
    setType, setMessage, setEmail, submit,
    dismissSent: () => setSent(false),
  };
}
