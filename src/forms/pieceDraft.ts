import {
  quotePiece, simulateSale, type PieceEvaluation, type PieceInput, type SaleQuote,
} from '@/domain/calculator';
import { CUSTOM_EXTRA_ID } from '@/domain/extras';
import { parseDecimal } from '@/domain/format';
import { resolveParams } from '@/domain/resolveParams';
import type { Channel, Params, Piece, PieceExtra } from '@/domain/types';
import { DEFAULT_MARGIN_PERCENT, formatNumericInput, parseMarginPercent } from './numberInput';

export type ExtraDraft = { value: string; quantity: string; unitCost: string; customName?: string };

/** The piece as typed in the Calcular form: numbers are still text. */
export type PieceDraft = {
  printHours: string;
  netWeightG: string;
  colorSwaps: number;
  postProcessMin: string;
  filamentPricePerKg: string;
  margin: string;
  extras: readonly ExtraDraft[];
};

export const EMPTY_PIECE_DRAFT: PieceDraft = {
  printHours: '',
  netWeightG: '',
  colorSwaps: 0,
  postProcessMin: '0',
  filamentPricePerKg: '',
  margin: DEFAULT_MARGIN_PERCENT,
  extras: [],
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

type ParsedDraft =
  | { status: 'ok'; input: PieceInput }
  | { status: 'missing-piece' }
  | { status: 'invalid-extras' };

function parseExtras(drafts: readonly ExtraDraft[]): PieceExtra[] | null {
  const extras: PieceExtra[] = [];
  for (const item of drafts) {
    const quantity = parseDecimal(item.quantity);
    const unitCost = parseDecimal(item.unitCost);
    const customName = item.customName?.trim();
    const unnamed = item.value === CUSTOM_EXTRA_ID && !customName;
    if (quantity === null || quantity <= 0 || unitCost === null || unitCost < 0 || unnamed) return null;
    extras.push({ extraId: item.value, quantity, unitCost, ...(customName && { customName }) });
  }
  return extras;
}

/** Turns the typed form into numbers, or says which part of it is not ready yet. */
export function parsePieceDraft(draft: PieceDraft): ParsedDraft {
  const printHours = parseDecimal(draft.printHours);
  const netWeightG = parseDecimal(draft.netWeightG);
  const postProcessMin = parseDecimal(draft.postProcessMin);
  const filamentPricePerKg = parseDecimal(draft.filamentPricePerKg);
  const invalidFilament = draft.filamentPricePerKg.trim() !== '' && (filamentPricePerKg === null || filamentPricePerKg < 0);

  if (printHours === null || printHours <= 0) return { status: 'missing-piece' };
  if (netWeightG === null || netWeightG <= 0) return { status: 'missing-piece' };
  if (postProcessMin === null || postProcessMin < 0 || invalidFilament) return { status: 'missing-piece' };

  const extras = parseExtras(draft.extras);
  if (!extras) return { status: 'invalid-extras' };

  return {
    status: 'ok',
    input: {
      printHours,
      netWeightG,
      colorSwaps: draft.colorSwaps,
      postProcessMin,
      filamentPricePerKg: filamentPricePerKg ?? undefined,
      margin: parseMarginPercent(draft.margin),
      extras,
    },
  };
}

export type DraftEvaluation = PieceEvaluation | { status: 'missing-piece' } | { status: 'invalid-extras' };

/** What the Calcular screen shows for the form as it is typed. Missing parameters come before anything else. */
export function evaluatePiece(draft: PieceDraft, params: Params, channels: readonly Channel[]): DraftEvaluation {
  const resolved = resolveParams(params);
  if (Array.isArray(resolved)) return { status: 'missing-params', fields: resolved };

  const parsed = parsePieceDraft(draft);
  return parsed.status === 'ok' ? quotePiece(parsed.input, params, channels) : parsed;
}

/** RN-10 for a price as typed; null while the text is not a positive price. */
export function simulateSaleInput(
  input: string, cost: number, channels: readonly Channel[], taxRate: number,
): SaleQuote[] | null {
  const price = parseDecimal(input);
  return price === null || price <= 0 ? null : simulateSale(price, cost, channels, taxRate);
}
