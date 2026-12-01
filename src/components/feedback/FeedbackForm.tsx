'use client';

import { CircleNotch } from '@phosphor-icons/react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button } from '../ui/Button';
import { GlassCard } from '../ui/GlassCard';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Toast } from '../ui/Toast';
import ui from '../ui/ui.module.css';
import {
  FEEDBACK_TYPES, feedbackEndpoint, parseFeedback, sendFeedback, type FeedbackErrors,
} from './feedback';
import styles from './feedback.module.css';

const DEFAULT_TYPE = FEEDBACK_TYPES[0].value;
const NOT_CONFIGURED = 'O envio de feedback não está disponível no momento. Tente de novo mais tarde.';
const SEND_FAILED = 'Não foi possível enviar. Confira sua conexão e tente de novo.';

export function FeedbackForm() {
  const id = useId();
  const honeypot = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<string>(DEFAULT_TYPE);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FeedbackErrors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useRef<HTMLFormElement>(null);
  const focusInvalid = useRef(false);

  // After a refused submit, focus goes to the first invalid field, which reads its error.
  useEffect(() => {
    if (!focusInvalid.current) return;
    focusInvalid.current = false;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  const messageId = `${id}-message`;
  const emailId = `${id}-email`;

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
    focusInvalid.current = !parsed.ok;
    setErrors(parsed.ok ? {} : parsed.errors);
    if (!parsed.ok) return;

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

  return (
    <section id="feedback" className={styles.section} aria-label="Fale com a gente">
      <GlassCard title="Fale com a gente">
        <form ref={form} className={styles.form} noValidate aria-busy={sending} onSubmit={submit}>
          <SegmentedControl label="Tipo" name="type" value={type} options={FEEDBACK_TYPES}
            onValueChange={setType} />
          <div className={styles.field}>
            <label htmlFor={messageId}>Mensagem</label>
            <textarea id={messageId} name="message" rows={5} required value={message}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={`${messageId}-hint${errors.message ? ` ${messageId}-error` : ''}`}
              onChange={(event) => setMessage(event.currentTarget.value)} />
            <p className={ui.hint} id={`${messageId}-hint`}>De 10 a 2.000 caracteres.</p>
            {errors.message && <p className={ui.error} id={`${messageId}-error`}>{errors.message}</p>}
          </div>
          <div className={styles.field}>
            <label htmlFor={emailId}>E-mail para resposta (opcional)</label>
            <input id={emailId} name="email" type="email" inputMode="email" autoComplete="email"
              value={email}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${emailId}-error` : undefined}
              onChange={(event) => setEmail(event.currentTarget.value)} />
            {errors.email && <p className={ui.error} id={`${emailId}-error`}>{errors.email}</p>}
          </div>
          <div hidden aria-hidden="true">
            <input ref={honeypot} type="text" name="_gotcha" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          {failure && <p className={ui.error} role="alert">{failure}</p>}
          <Button type="submit" disabled={sending}>
            {sending
              ? <><CircleNotch className={styles.spinner} aria-hidden="true" />Enviando…</>
              : 'Enviar'}
          </Button>
        </form>
      </GlassCard>
      {sent && (
        <div className={styles.notice}>
          <Toast message="Feedback enviado. Obrigado!" onDismiss={() => setSent(false)} />
        </div>
      )}
    </section>
  );
}
