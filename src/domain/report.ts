import { featuredQuote, quotePiece, type ChannelQuote, type PieceEvaluation, type PieceInput } from './calculator';
import { CHANNEL_FEES_REFERENCE_DATE } from './defaults';
import { ENERGY_TARIFFS } from './energyTariffs';
import { CUSTOM_EXTRA_LABEL, EXTRAS } from './extras';
import { CUSTOM_PRINTER_ID, CUSTOM_PRINTER_LABEL, PRINTERS } from './printers';
import { resolveParams } from './resolveParams';
import type { Channel, EnergyTariff, Params, Piece } from './types';

type ReportSource = {
  params: Params;
  channels: readonly Channel[];
  pieces: readonly Piece[];
};

export type ReportExtra = { name: string; quantity: number; unitCost: number; total: number };

export type ReportPiece = {
  piece: Piece;
  result: PieceEvaluation;
  featured: ChannelQuote | undefined;
  filamentPricePerKg: number | null;
  extras: ReportExtra[];
};

export type PriceReport = {
  params: Params;
  missingParams: boolean;
  printerName: string | null;
  printerPowerW: number | null;
  tariff: EnergyTariff | undefined;
  feesReferenceDate: string;
  pieceNotFound: boolean;
  pieces: ReportPiece[];
  taxNotConsidered: boolean;
};

function reportPiece(piece: Piece, params: Params, channels: readonly Channel[]): ReportPiece {
  // Same function the Calcular screen ends in, so both always show the same values.
  const result = quotePiece(piece, params, channels);

  return {
    piece,
    result,
    featured: result.status === 'ready' ? featuredQuote(result.quotes, piece.preferredChannelId) : undefined,
    filamentPricePerKg: piece.filamentPricePerKg ?? params.filamentPricePerKg,
    extras: piece.extras.map(({ extraId, customName, quantity, unitCost }) => ({
      name: EXTRAS.find(({ id }) => id === extraId)?.name ?? customName ?? CUSTOM_EXTRA_LABEL,
      quantity,
      unitCost,
      total: quantity * unitCost,
    })),
  };
}

/**
 * Everything the printed report shows. With `pieceId` the report covers only that piece;
 * `pieceNotFound` tells the caller the ID is not among the saved pieces.
 */
export function buildPriceReport({ params, channels, pieces }: ReportSource, pieceId?: string | null): PriceReport {
  const resolved = resolveParams(params);
  const missingParams = Array.isArray(resolved);
  const selected = pieceId ? pieces.filter(({ id }) => id === pieceId) : pieces;
  const printer = PRINTERS.find(({ id }) => id === params.printerId);
  const customPrinter = params.printerId === CUSTOM_PRINTER_ID;

  return {
    params,
    missingParams,
    printerName: printer ? `${printer.brand} ${printer.model}` : customPrinter ? CUSTOM_PRINTER_LABEL : null,
    printerPowerW: Array.isArray(resolved) ? printer?.avgPowerW ?? null : resolved.printerPowerW,
    tariff: ENERGY_TARIFFS.find(({ uf }) => uf === params.stateUf),
    feesReferenceDate: CHANNEL_FEES_REFERENCE_DATE,
    pieceNotFound: Boolean(pieceId) && selected.length === 0,
    pieces: missingParams ? [] : selected.map((piece) => reportPiece(piece, params, channels)),
    // RN-14: every price uses the current tax of the parameters.
    taxNotConsidered: params.defaultTaxRate === 0,
  };
}

type CurrentPiece = PieceInput & Pick<Piece, 'name' | 'preferredChannelId'>;

/**
 * True when the piece on screen is exactly the saved one, so a report built from storage matches the screen.
 * The tax is not compared: screen and report both read it from the parameters.
 */
export function isSavedPieceCurrent(saved: Piece | undefined, current: CurrentPiece): boolean {
  if (!saved) return false;

  return saved.name === current.name.trim() &&
    saved.printHours === current.printHours &&
    saved.netWeightG === current.netWeightG &&
    saved.colorSwaps === current.colorSwaps &&
    saved.postProcessMin === current.postProcessMin &&
    saved.filamentPricePerKg === current.filamentPricePerKg &&
    saved.margin === current.margin &&
    saved.preferredChannelId === current.preferredChannelId &&
    saved.extras.length === current.extras.length &&
    saved.extras.every((extra, index) => {
      const other = current.extras[index];
      return extra.extraId === other.extraId && extra.customName === other.customName &&
        extra.quantity === other.quantity && extra.unitCost === other.unitCost;
    });
}
