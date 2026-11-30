import { DEFAULT_MARGIN, MIN_MARGIN } from './defaults';

export const DEFAULT_MARGIN_PERCENT = String(DEFAULT_MARGIN * 100);

export function isValidMarginPercent(input: string): boolean {
  const rate = Number(input.trim().replace(',', '.')) / 100;
  return /^\d+(?:[,.]\d+)?$/.test(input.trim()) && rate > MIN_MARGIN && rate < 1;
}

export function stepInteger(value: number, direction: -1 | 1, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + direction));
}
