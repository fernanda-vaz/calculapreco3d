import type { Piece, ResolvedParams } from './types';

type PieceCostInput = Pick<
  Piece,
  'printHours' | 'netWeightG' | 'colorSwaps' | 'postProcessMin' | 'filamentPricePerKg' | 'extras'
>;

export function computeCost(piece: PieceCostInput, params: ResolvedParams) {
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
