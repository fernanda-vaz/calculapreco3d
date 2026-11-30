import { z } from 'zod';

export const FEEDBACK_TYPES = [
  { value: 'question', label: 'Dúvida' },
  { value: 'suggestion', label: 'Sugestão' },
  { value: 'comment', label: 'Comentário' },
] as const;

export type FeedbackType = (typeof FEEDBACK_TYPES)[number]['value'];

export const MESSAGE_MIN_LENGTH = 10;
export const MESSAGE_MAX_LENGTH = 2000;

const FORMSPARK_URL = 'https://submit-form.com/';

export type FeedbackValues = { type: string; message: string; email: string };
export type FeedbackBody = { type: string; message: string; email?: string };
export type FeedbackErrors = { message?: string; email?: string };

const feedbackSchema = z.object({
  type: z.enum(FEEDBACK_TYPES.map(({ value }) => value)),
  message: z.string().trim()
    .min(MESSAGE_MIN_LENGTH, 'Escreva pelo menos 10 caracteres.')
    .max(MESSAGE_MAX_LENGTH, 'A mensagem pode ter até 2.000 caracteres.'),
  email: z.string().trim().refine(
    (value) => value === '' || z.email().safeParse(value).success,
    'Informe um e-mail válido ou deixe o campo em branco.',
  ),
});

/** Validates the form and builds the JSON body Formspark receives. */
export function parseFeedback(values: FeedbackValues):
  | { ok: true; body: FeedbackBody }
  | { ok: false; errors: FeedbackErrors } {
  const parsed = feedbackSchema.safeParse(values);
  if (!parsed.success) {
    const errors: FeedbackErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if ((field === 'message' || field === 'email') && !errors[field]) errors[field] = issue.message;
    }
    return { ok: false, errors };
  }
  const { type, message, email } = parsed.data;
  const label = FEEDBACK_TYPES.find(({ value }) => value === type)?.label ?? type;
  return { ok: true, body: { type: label, message, ...(email ? { email } : {}) } };
}

/** Returns null when the form id is missing, so nothing is sent to a broken URL. */
export function feedbackEndpoint(formId: string | undefined): string | null {
  const id = formId?.trim();
  return id ? `${FORMSPARK_URL}${encodeURIComponent(id)}` : null;
}

export async function sendFeedback(
  endpoint: string, body: FeedbackBody, fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    return response.ok;
  } catch {
    return false;
  }
}
