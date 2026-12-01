import { computeCost, type PieceCost } from './cost';
import { priceForChannel, profitAt, type ChannelPrices, type SaleResult } from './pricing';
import { resolveParams, type MissingParam } from './resolveParams';
import type { Channel, Params, Piece } from './types';

/** What defines the price of a piece. `margin` is null while the desired margin is not valid. */
export type PieceInput = Pick<
  Piece,
  'printHours' | 'netWeightG' | 'colorSwaps' | 'postProcessMin' | 'filamentPricePerKg' | 'extras'
> & { margin: number | null };

export type ChannelQuote = ChannelPrices & { channel: Channel };

export type PieceEvaluation =
  | { status: 'missing-params'; fields: MissingParam[] }
  | { status: 'ready'; cost: PieceCost; quotes: ChannelQuote[]; piece: PieceInput & { taxRate: number } };

export type ReadyEvaluation = Extract<PieceEvaluation, { status: 'ready' }>;

export type SaleQuote = { channel: Channel; result: SaleResult };

/** Cost of the piece and its minimum and indicated price in every enabled channel. */
export function quotePiece(input: PieceInput, params: Params, channels: readonly Channel[]): PieceEvaluation {
  const resolved = resolveParams(params);
  if (Array.isArray(resolved)) return { status: 'missing-params', fields: resolved };

  // Every calculation uses the current tax of the parameters (RN-14).
  const piece = {
    printHours: input.printHours,
    netWeightG: input.netWeightG,
    colorSwaps: input.colorSwaps,
    postProcessMin: input.postProcessMin,
    filamentPricePerKg: input.filamentPricePerKg,
    margin: input.margin,
    taxRate: params.defaultTaxRate,
    extras: input.extras,
  };
  const cost = computeCost(piece, resolved);
  const quotes = channels.filter(({ enabled }) => enabled).map((channel) => ({
    channel,
    ...priceForChannel(cost.totalCost, channel, piece.margin, piece.taxRate),
  }));

  return { status: 'ready', cost, quotes, piece };
}

/** The quote shown in evidence: the preferred channel when it is still enabled, otherwise the first one. */
export function featuredQuote(quotes: readonly ChannelQuote[], preferredChannelId?: string): ChannelQuote | undefined {
  return quotes.find(({ channel }) => channel.id === preferredChannelId) ?? quotes[0];
}

/** Profit and real margin of selling at `price` in every enabled channel (RN-10). */
export function simulateSale(price: number, cost: number, channels: readonly Channel[], taxRate: number): SaleQuote[] {
  return channels.filter(({ enabled }) => enabled).map((channel) => ({
    channel,
    result: profitAt(price, cost, channel, taxRate),
  }));
}
