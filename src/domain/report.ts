import { draftFromPiece, evaluatePiece } from './calculator';
import { CHANNEL_FEES_REFERENCE_DATE } from './defaults';
import { ENERGY_TARIFFS } from './energyTariffs';
import { EXTRAS } from './extras';
import { PRINTERS } from './printers';
import { resolveParams } from './resolveParams';
import type { Channel, Params, Piece } from './types';

type ReportSource = {
  params: Params;
  channels: readonly Channel[];
  pieces: readonly Piece[];
};

// `taxRate` is left out on purpose: it only records the tax in force when the piece was saved.
type PieceFields = Omit<Piece, 'id' | 'updatedAt' | 'taxRate'>;

function reportPiece(piece: Piece, params: Params, channels: readonly Channel[]) {
  // Same call the Calcular screen makes for a saved piece, so both always show the same values.
  // The tax is always the current one from the parameters, never the one recorded in the piece.
  const result = evaluatePiece(draftFromPiece(piece), params, PRINTERS, channels);
  const featured = result.status === 'ready'
    ? result.quotes.find(({ channel }) => channel.id === piece.preferredChannelId) ?? result.quotes[0]
    : undefined;

  return {
    piece,
    result,
    featured,
    filamentPricePerKg: piece.filamentPricePerKg ?? params.filamentPricePerKg,
    extras: piece.extras.map(({ extraId, customName, quantity, unitCost }) => ({
      name: EXTRAS.find(({ id }) => id === extraId)?.name ?? customName ?? 'Outro',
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
export function buildPriceReport({ params, channels, pieces }: ReportSource, pieceId?: string | null) {
  const resolved = resolveParams(params, PRINTERS);
  const missingParams = Array.isArray(resolved);
  const selected = pieceId ? pieces.filter(({ id }) => id === pieceId) : pieces;
  const printer = PRINTERS.find(({ id }) => id === params.printerId);
  const tariff = ENERGY_TARIFFS.find(({ uf }) => uf === params.stateUf);

  return {
    params,
    missingParams,
    printerName: printer ? `${printer.brand} ${printer.model}` : params.printerId === 'outra' ? 'Outra' : null,
    printerPowerW: missingParams ? printer?.avgPowerW ?? null : resolved.printerPowerW,
    tariff,
    feesReferenceDate: CHANNEL_FEES_REFERENCE_DATE,
    pieceNotFound: Boolean(pieceId) && selected.length === 0,
    pieces: missingParams ? [] : selected.map((piece) => reportPiece(piece, params, channels)),
    // RN-14: every price uses the current tax of the parameters.
    taxNotConsidered: params.defaultTaxRate === 0,
  };
}

export type PriceReport = ReturnType<typeof buildPriceReport>;

/**
 * True when the piece on screen is exactly the saved one, so a report built from storage matches the screen.
 * The tax is not compared: screen and report both read it from the parameters.
 */
export function isSavedPieceCurrent(saved: Piece | undefined, current: PieceFields): boolean {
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
