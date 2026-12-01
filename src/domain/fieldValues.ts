import { DEFAULT_MARGIN, MIN_MARGIN } from './defaults';
import { parseDecimal } from './format';


export const DEFAULT_MARGIN_PERCENT = String(DEFAULT_MARGIN * 100);

export function isValidMarginPercent(input: string): boolean {
  return parseMarginPercent(input) !== null;
}

export function parseMarginPercent(input: string): number | null {
  const rate = parseParameterNumber(input, true);
  return rate !== null && rate > MIN_MARGIN && rate < 1 ? rate : null;
}

export function stepInteger(value: number, direction: -1 | 1, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + direction));
}

export function formatNumericInput(value: number | null, percent = false): string {
  if (value === null) return '';
  const formatted = percent ? Number((value * 100).toPrecision(15)) : value;
  return String(formatted).replace('.', ',');
}

export function parseParameterNumber(value: string, percent = false): number | null {
  const parsed = parseDecimal(value);
  return percent && parsed !== null ? parsed / 100 : parsed;
}
