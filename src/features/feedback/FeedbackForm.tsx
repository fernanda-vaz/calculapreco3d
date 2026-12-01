'use client';

import { CircleNotch } from '@phosphor-icons/react';
import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { FieldError, FieldHint } from '@/components/ui/FieldMessage';
import { GlassCard } from '@/components/ui/GlassCard';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ToastRegion } from '@/components/ui/ToastRegion';
import { FEEDBACK_TYPES } from './feedback';
import { useFeedbackForm } from './useFeedbackForm';
import styles from './feedback.module.css';

export function FeedbackForm() {
  const id = useId();
  const messageId = `${id}-message`;
  const emailId = `${id}-email`;
  const {
    form, honeypot, type, message, email, errors, failure, sending, sent,
    setType, setMessage, setEmail, submit, dismissSent,
  } = useFeedbackForm();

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
            <FieldHint id={`${messageId}-hint`}>De 10 a 2.000 caracteres.</FieldHint>
            {errors.message && <FieldError id={`${messageId}-error`}>{errors.message}</FieldError>}
          </div>
          <div className={styles.field}>
            <label htmlFor={emailId}>E-mail para resposta (opcional)</label>
            <input id={emailId} name="email" type="email" inputMode="email" autoComplete="email"
              value={email}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${emailId}-error` : undefined}
              onChange={(event) => setEmail(event.currentTarget.value)} />
            {errors.email && <FieldError id={`${emailId}-error`}>{errors.email}</FieldError>}
          </div>
          <div hidden aria-hidden="true">
            <input ref={honeypot} type="text" name="_gotcha" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          {failure && <FieldError role="alert">{failure}</FieldError>}
          <Button type="submit" disabled={sending}>
            {sending
              ? <><CircleNotch className={styles.spinner} aria-hidden="true" />Enviando…</>
              : 'Enviar'}
          </Button>
        </form>
      </GlassCard>
      <ToastRegion message={sent ? 'Feedback enviado. Obrigado!' : ''} onDismiss={dismissSent} />
    </section>
  );
}
