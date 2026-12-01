import { DEFAULT_MARGIN, MIN_MARGIN } from '@/domain/defaults';
import { parseDecimal } from '@/domain/format';

export const DEFAULT_MARGIN_PERCENT = String(DEFAULT_MARGIN * 100);

/** Text shown in a numeric field for a stored value; a rate is shown as a percentage. */
export function formatNumericInput(value: number | null, percent = false): string {
  if (value === null) return '';
  const formatted = percent ? Number((value * 100).toPrecision(15)) : value;
  return String(formatted).replace('.', ',');
}

/** Number typed in a field, or null when it is empty or not a number; a percentage becomes a rate. */
export function parseParameterNumber(value: string, percent = false): number | null {
  const parsed = parseDecimal(value);
  return percent && parsed !== null ? parsed / 100 : parsed;
}

/** Desired margin typed as a percentage; null unless it is above the minimum margin and below 100%. */
export function parseMarginPercent(input: string): number | null {
  const rate = parseParameterNumber(input, true);
  return rate !== null && rate > MIN_MARGIN && rate < 1 ? rate : null;
}

export function isValidMarginPercent(input: string): boolean {
  return parseMarginPercent(input) !== null;
}

export function stepInteger(value: number, direction: -1 | 1, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + direction));
}

export function numericFieldError(value: string, minimum: 'positive' | 'nonnegative'): string | undefined {
  if (!value) return undefined;
  const amount = parseDecimal(value);
  if (amount !== null && (minimum === 'positive' ? amount > 0 : amount >= 0)) return undefined;
  return minimum === 'positive' ? 'Informe um valor maior que zero.' : 'Informe um valor não negativo.';
}
