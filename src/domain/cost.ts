import type { Piece, ResolvedParams } from './types';

type PieceCostInput = Pick<
  Piece,
  'printHours' | 'netWeightG' | 'colorSwaps' | 'postProcessMin' | 'filamentPricePerKg' | 'extras'
>;

export type PieceCost = {
  totalFilamentG: number;
  filamentCost: number;
  energyCost: number;
  depreciationCost: number;
  laborCost: number;
  directSubtotal: number;
  printCost: number;
  failureCost: number;
  extrasCost: number;
  totalCost: number;
};

export function computeCost(piece: PieceCostInput, params: ResolvedParams): PieceCost {
  const totalFilamentG = piece.netWeightG + piece.colorSwaps * params.purgePerColorSwapG;
  const filamentPricePerKg = piece.filamentPricePerKg ?? params.filamentPricePerKg;
  const filamentCost = (totalFilamentG / 1000) * filamentPricePerKg;
  const energyCost = ((piece.printHours * params.printerPowerW) / 1000) * params.energyPricePerKwh;
  const depreciationCost = (piece.printHours * params.printerCost) / params.printerLifeHours;
  const laborCost = (piece.postProcessMin / 60) * params.laborRatePerHour;
  const directSubtotal = filamentCost + energyCost + depreciationCost + laborCost;
  const printCost = directSubtotal / (1 - params.failureRate);
  const failureCost = printCost - directSubtotal;
  const extrasCost = piece.extras.reduce((total, extra) => total + extra.quantity * extra.unitCost, 0);

  return {
    totalFilamentG,
    filamentCost,
    energyCost,
    depreciationCost,
    laborCost,
    directSubtotal,
    printCost,
    failureCost,
    extrasCost,
    totalCost: printCost + extrasCost,
  };
}

/** The parts that add up to the total cost, in display order. */
const COST_PARTS = [
  { id: 'filament', key: 'filamentCost', label: 'Filamento' },
  { id: 'energy', key: 'energyCost', label: 'Energia' },
  { id: 'depreciation', key: 'depreciationCost', label: 'Depreciação' },
  { id: 'labor', key: 'laborCost', label: 'Mão de obra' },
  { id: 'failures', key: 'failureCost', label: 'Falhas' },
  { id: 'extras', key: 'extrasCost', label: 'Materiais extras' },
] as const;

export type CostPart = {
  id: (typeof COST_PARTS)[number]['id'];
  label: string;
  amount: number;
  /** Fraction of the total cost, from 0 to 1. */
  share: number;
};

export function costBreakdown(cost: PieceCost): CostPart[] {
  return COST_PARTS.map(({ id, key, label }) => ({
    id,
    label,
    amount: cost[key],
    share: cost.totalCost > 0 ? cost[key] / cost.totalCost : 0,
  }));
}
