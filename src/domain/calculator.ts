import { computeCost } from './cost';
import { parseDecimal } from './format';
import { formatNumericInput, parseMarginPercent } from './fieldValues';
import { priceForChannel, profitAt } from './pricing';
import { resolveParams } from './resolveParams';
import type { Channel, Params, Piece, PieceExtra, Printer } from './types';

export type PieceDraft = {
  printHours: string;
  netWeightG: string;
  colorSwaps: number;
  postProcessMin: string;
  filamentPricePerKg: string;
  margin: string;
  extras: readonly { value: string; quantity: string; unitCost: string; customName?: string }[];
};

export function draftFromPiece(piece: Piece): PieceDraft {
  return {
    printHours: formatNumericInput(piece.printHours),
    netWeightG: formatNumericInput(piece.netWeightG),
    colorSwaps: piece.colorSwaps,
    postProcessMin: formatNumericInput(piece.postProcessMin),
    filamentPricePerKg: formatNumericInput(piece.filamentPricePerKg ?? null),
    margin: formatNumericInput(piece.margin, true),
    extras: piece.extras.map(({ extraId, quantity, unitCost, customName }) => ({
      value: extraId,
      quantity: formatNumericInput(quantity),
      unitCost: formatNumericInput(unitCost),
      customName,
    })),
  };
}

export function evaluatePiece(draft: PieceDraft, params: Params, printers: readonly Printer[], channels: readonly Channel[]) {
  const resolved = resolveParams(params, printers);
  if (Array.isArray(resolved)) return { status: 'missing-params' as const, fields: resolved };

  const printHours = parseDecimal(draft.printHours);
  const netWeightG = parseDecimal(draft.netWeightG);
  const postProcessMin = parseDecimal(draft.postProcessMin);
  const filamentPricePerKg = parseDecimal(draft.filamentPricePerKg);

  if (
    printHours === null || printHours <= 0 || netWeightG === null || netWeightG <= 0 ||
    postProcessMin === null || postProcessMin < 0 ||
    (draft.filamentPricePerKg.trim() !== '' && (filamentPricePerKg === null || filamentPricePerKg < 0))
  ) return { status: 'missing-piece' as const };

  const extras: PieceExtra[] = [];
  for (const item of draft.extras) {
    const quantity = parseDecimal(item.quantity);
    const unitCost = parseDecimal(item.unitCost);
    const customName = item.customName?.trim();
    if (quantity === null || quantity <= 0 || unitCost === null || unitCost < 0 ||
      (item.value === 'outro' && !customName)) {
      return { status: 'invalid-extras' as const };
    }
    extras.push({ extraId: item.value, quantity, unitCost, ...(customName && { customName }) });
  }

  const margin = parseMarginPercent(draft.margin) ?? NaN;
  const piece = {
    printHours,
    netWeightG,
    colorSwaps: draft.colorSwaps,
    postProcessMin,
    filamentPricePerKg: filamentPricePerKg ?? undefined,
    margin,
    taxRate: params.defaultTaxRate,
    extras,
  };
  const cost = computeCost(piece, resolved);
  const quotes = channels.filter(({ enabled }) => enabled).map((channel) => ({
    channel,
    ...priceForChannel(cost.totalCost, channel, margin, piece.taxRate),
  }));

  return { status: 'ready' as const, cost, quotes, piece };
}

export function costShare(amount: number, total: number): string {
  return total > 0 ? `${amount / total * 100}%` : '0%';
}

export function simulateSale(input: string, cost: number, channels: readonly Channel[], taxRate: number) {
  const price = parseDecimal(input);
  if (price === null || price <= 0) return null;

  return channels.filter(({ enabled }) => enabled).map((channel) => ({
    channel,
    result: profitAt(price, cost, channel, taxRate),
  }));
}

export function numericFieldError(value: string, minimum: 'positive' | 'nonnegative'): string | undefined {
  if (!value) return undefined;
  const amount = parseDecimal(value);
  if (amount !== null && (minimum === 'positive' ? amount > 0 : amount >= 0)) return undefined;
  return minimum === 'positive' ? 'Informe um valor maior que zero.' : 'Informe um valor não negativo.';
}
