import { z } from 'zod';
import { MIN_MARGIN } from '@/domain/defaults';
import { CUSTOM_EXTRA_ID } from '@/domain/extras';
import { areFeeTiersContinuous } from '@/domain/feeTiers';

const identifier = z.string().min(1);
const name = z.string().trim().min(1);
const nonnegative = z.number().nonnegative();
const positive = z.number().positive();
const rate = nonnegative.lt(1);

const originalParamsSchema = z.object({
  energyPricePerKwh: nonnegative.nullable(),
  printerId: identifier.nullable(),
  customPowerW: positive.nullable(),
  printerCost: nonnegative.nullable(),
  printerLifeHours: positive.nullable(),
  filamentPricePerKg: nonnegative.nullable(),
  purgePerColorSwapG: nonnegative.nullable(),
  laborRatePerHour: nonnegative.nullable(),
  failureRate: rate,
  defaultTaxRate: rate,
});

export const paramsSchema = originalParamsSchema.extend({
  stateUf: z.string().regex(/^[A-Z]{2}$/).nullable(),
  energyPriceEdited: z.boolean(),
});

const feeTierSchema = z.object({
  id: identifier,
  minPrice: nonnegative,
  maxPrice: nonnegative.nullable(),
  commission: rate,
  fixedFee: nonnegative,
});

export const channelSchema = z.object({
  id: identifier,
  name,
  kind: z.enum(['marketplace', 'presencial']),
  enabled: z.boolean(),
  tiers: z.array(feeTierSchema).refine(areFeeTiersContinuous, {
    message: 'As faixas devem cobrir todos os centavos em ordem e terminar sem teto.',
  }),
  note: z.string().optional(),
});

const pieceExtraSchema = z.object({
  extraId: identifier,
  customName: name.optional(),
  quantity: positive,
  unitCost: nonnegative,
}).refine((item) => item.extraId !== CUSTOM_EXTRA_ID || item.customName !== undefined, {
  path: ['customName'],
  message: 'Informe o nome do material extra.',
});

const originalPieceSchema = z.object({
  id: identifier,
  name,
  printHours: positive,
  netWeightG: positive,
  colorSwaps: z.number().int().nonnegative(),
  postProcessMin: nonnegative,
  filamentPricePerKg: nonnegative.optional(),
  margin: z.number().gt(MIN_MARGIN).lt(1),
  taxRate: rate,
  preferredChannelId: identifier.optional(),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const pieceSchema = originalPieceSchema.extend({ extras: z.array(pieceExtraSchema) });

export const savedStateSchema = z.object({
  params: paramsSchema,
  channels: z.array(channelSchema),
  pieces: z.array(pieceSchema),
});

const previousStateSchema = savedStateSchema.extend({
  params: originalParamsSchema.extend({
    stateUf: paramsSchema.shape.stateUf.optional(),
    energyPriceEdited: z.boolean().optional(),
  }),
  pieces: z.array(pieceSchema.extend({ extras: z.array(pieceExtraSchema).optional() })),
});

export type SavedState = z.infer<typeof savedStateSchema>;
export const STORAGE_VERSION = 1;

export function migrateSavedState(saved: unknown, version: number): SavedState {
  if (version !== 0) throw new Error('Versão dos dados salvos não reconhecida.');

  const previous = previousStateSchema.parse(saved);
  return {
    ...previous,
    params: {
      ...previous.params,
      stateUf: previous.params.stateUf ?? null,
      energyPriceEdited: previous.params.energyPriceEdited ?? false,
    },
    pieces: previous.pieces.map((piece) => ({ ...piece, extras: piece.extras ?? [] })),
  };
}
