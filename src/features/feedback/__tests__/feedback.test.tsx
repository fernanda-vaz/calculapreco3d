// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { feedbackEndpoint, parseFeedback } from '@/features/feedback/feedback';
import { FeedbackButton } from '@/features/feedback/FeedbackButton';
import { FeedbackForm } from '@/features/feedback/FeedbackForm';

const FORM_ID = 'test-form-id';
const MESSAGE = 'O cálculo de energia ficou ótimo.';
const fetchMock = vi.fn<typeof fetch>();

function okResponse() {
  return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function messageField() {
  return screen.getByLabelText<HTMLTextAreaElement>('Mensagem');
}

function emailField() {
  return screen.getByLabelText<HTMLInputElement>(/E-mail para resposta/);
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('NEXT_PUBLIC_FORMSPARK_FORM_ID', FORM_ID);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('parseFeedback', () => {
  it('builds the body with the type label, trimmed text and no empty e-mail', () => {
    expect(parseFeedback({ type: 'suggestion', message: `  ${MESSAGE}  `, email: ' ' }))
      .toEqual({ ok: true, body: { type: 'Sugestão', message: MESSAGE } });
    expect(parseFeedback({ type: 'question', message: MESSAGE, email: ' ana@exemplo.com.br ' }))
      .toEqual({ ok: true, body: { type: 'Dúvida', message: MESSAGE, email: 'ana@exemplo.com.br' } });
  });

  it('accepts the message length limits and rejects what is outside them', () => {
    const parse = (message: string) => parseFeedback({ type: 'comment', message, email: '' });
    expect(parse('a'.repeat(10)).ok).toBe(true);
    expect(parse('a'.repeat(2000)).ok).toBe(true);
    expect(parse('a'.repeat(9))).toEqual({ ok: false, errors: { message: 'Escreva pelo menos 10 caracteres.' } });
    expect(parse(`${'a'.repeat(9)}      `).ok).toBe(false);
    expect(parse('a'.repeat(2001)))
      .toEqual({ ok: false, errors: { message: 'A mensagem pode ter até 2.000 caracteres.' } });
  });

  it('rejects an invalid e-mail and an unknown type', () => {
    expect(parseFeedback({ type: 'comment', message: MESSAGE, email: 'ana@' }))
      .toEqual({ ok: false, errors: { email: 'Informe um e-mail válido ou deixe o campo em branco.' } });
    expect(parseFeedback({ type: 'spam', message: MESSAGE, email: '' }).ok).toBe(false);
  });
});

describe('feedbackEndpoint', () => {
  it('needs a form id', () => {
    expect(feedbackEndpoint('abc123')).toBe('https://submit-form.com/abc123');
    expect(feedbackEndpoint(undefined)).toBeNull();
    expect(feedbackEndpoint('  ')).toBeNull();
  });
});

describe('FeedbackForm', () => {
  it('renders the anchor, the card title and the three types', () => {
    const { container } = render(<FeedbackForm />);
    expect(container.querySelector('section#feedback')).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'Fale com a gente' }).textContent).toBe('[ Fale com a gente ]');
    expect(screen.getAllByRole('radio').map((radio) => (radio as HTMLInputElement).value))
      .toEqual(['question', 'suggestion', 'comment']);
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Dúvida' }).checked).toBe(true);
  });

  it('keeps the _gotcha trap in the form, hidden and out of the tab order', () => {
    const { container } = render(<FeedbackForm />);
    const trap = container.querySelector<HTMLInputElement>('form input[name="_gotcha"]');
    expect(trap).not.toBeNull();
    expect(trap?.closest('[hidden]')).not.toBeNull();
    expect(trap?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(trap?.tabIndex).toBe(-1);
    expect(screen.queryAllByRole('textbox')).toEqual([messageField(), emailField()]);
  });

  it('posts JSON to Formspark, shows the toast and clears the fields', async () => {
    fetchMock.mockResolvedValue(okResponse());
    const user = userEvent.setup();
    render(<FeedbackForm />);

    await user.click(screen.getByRole('radio', { name: 'Sugestão' }));
    await user.type(messageField(), MESSAGE);
    await user.type(emailField(), 'ana@exemplo.com.br');
    await user.click(screen.getByRole('button', { name: 'Enviar' }));

    expect((await screen.findByRole('status')).textContent).toBe('Feedback enviado. Obrigado!');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://submit-form.com/${FORM_ID}`);
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json', Accept: 'application/json' });
    expect(JSON.parse(String(init?.body)))
      .toEqual({ type: 'Sugestão', message: MESSAGE, email: 'ana@exemplo.com.br' });

    expect(messageField().value).toBe('');
    expect(emailField().value).toBe('');
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Dúvida' }).checked).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('disables the button and shows the indicator while sending', async () => {
    let respond: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise((resolve) => { respond = resolve; }));
    render(<FeedbackForm />);
    fireEvent.change(messageField(), { target: { value: MESSAGE } });
    submit();

    const busy = await screen.findByRole<HTMLButtonElement>('button', { name: 'Enviando…' });
    expect(busy.disabled).toBe(true);
    expect(busy.querySelector('svg')).not.toBeNull();

    respond(okResponse());
    expect((await screen.findByRole<HTMLButtonElement>('button', { name: 'Enviar' })).disabled).toBe(false);
  });

  it.each([
    ['a network failure', () => fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))],
    ['a rejected submission', () => fetchMock.mockResolvedValue(new Response('Forbidden', { status: 403 }))],
  ])('keeps the text and reports the error after %s', async (_case, arrange) => {
    arrange();
    render(<FeedbackForm />);
    fireEvent.change(messageField(), { target: { value: MESSAGE } });
    fireEvent.change(emailField(), { target: { value: 'ana@exemplo.com.br' } });
    submit();

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Não foi possível enviar. Confira sua conexão e tente de novo.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(messageField().value).toBe(MESSAGE);
    expect(emailField().value).toBe('ana@exemplo.com.br');
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Enviar' }).disabled).toBe(false);
  });

  it.each([
    ['shorter than 10 characters', 'Muito bom', 'Escreva pelo menos 10 caracteres.'],
    ['longer than 2,000 characters', 'a'.repeat(2001), 'A mensagem pode ter até 2.000 caracteres.'],
  ])('does not send a message %s', (_case, text, error) => {
    render(<FeedbackForm />);
    fireEvent.change(messageField(), { target: { value: text } });
    submit();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText(error)).toBeTruthy();
    expect(messageField().getAttribute('aria-invalid')).toBe('true');
    expect(messageField().getAttribute('aria-describedby')).toContain(screen.getByText(error).id);
    expect(messageField().value).toBe(text);
  });

  it('does not send with an invalid e-mail', () => {
    render(<FeedbackForm />);
    fireEvent.change(messageField(), { target: { value: MESSAGE } });
    fireEvent.change(emailField(), { target: { value: 'ana@' } });
    submit();

    expect(fetchMock).not.toHaveBeenCalled();
    const error = screen.getByText('Informe um e-mail válido ou deixe o campo em branco.');
    expect(emailField().getAttribute('aria-describedby')).toBe(error.id);
    expect(emailField().getAttribute('aria-invalid')).toBe('true');
  });

  it('moves focus to the first invalid field after a refused submit', () => {
    render(<FeedbackForm />);
    fireEvent.change(emailField(), { target: { value: 'ana@' } });
    submit();
    expect(document.activeElement).toBe(messageField());
    expect(messageField().getAttribute('aria-describedby')).toContain('-error');

    fireEvent.change(messageField(), { target: { value: MESSAGE } });
    submit();
    expect(document.activeElement).toBe(emailField());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not send when the trap is filled', async () => {
    const { container } = render(<FeedbackForm />);
    fireEvent.change(messageField(), { target: { value: MESSAGE } });
    fireEvent.change(container.querySelector('input[name="_gotcha"]')!, { target: { value: 'bot' } });
    submit();

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fails clearly, without a request, when the form id is not configured', () => {
    vi.stubEnv('NEXT_PUBLIC_FORMSPARK_FORM_ID', '');
    render(<FeedbackForm />);
    fireEvent.change(messageField(), { target: { value: MESSAGE } });
    submit();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent)
      .toBe('O envio de feedback não está disponível no momento. Tente de novo mais tarde.');
    expect(messageField().value).toBe(MESSAGE);
  });
});

describe('FeedbackButton', () => {
  function renderPage(reducedMotion: boolean) {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.stubGlobal('matchMedia', vi.fn((query: string) => ({ matches: reducedMotion, media: query })));
    render(<><FeedbackButton /><FeedbackForm /></>);
    return scrollIntoView;
  }

  it('scrolls smoothly to #feedback and focuses the first field', async () => {
    const scrollIntoView = renderPage(false);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Enviar feedback' }));

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('feedback'));
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Dúvida' }));
  });

  it('skips the animation with prefers-reduced-motion', async () => {
    const scrollIntoView = renderPage(true);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Enviar feedback' }));

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Dúvida' }));
  });
});
