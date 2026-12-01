import { CUSTOM_PRINTER_ID, PRINTERS } from './printers';
import type { Params, Printer, ResolvedParams } from './types';

export type MissingParam = keyof Pick<
  Params,
  | 'energyPricePerKwh'
  | 'printerId'
  | 'customPowerW'
  | 'printerCost'
  | 'printerLifeHours'
  | 'filamentPricePerKg'
  | 'purgePerColorSwapG'
  | 'laborRatePerHour'
>;

export function resolveParams(
  params: Params,
  printers: readonly Printer[] = PRINTERS,
): ResolvedParams | MissingParam[] {
  const {
    energyPricePerKwh,
    printerId,
    customPowerW,
    printerCost,
    printerLifeHours,
    filamentPricePerKg,
    purgePerColorSwapG,
    laborRatePerHour,
    failureRate,
  } = params;
  const printerPowerW = printerId === CUSTOM_PRINTER_ID
    ? customPowerW ?? undefined
    : printers.find((printer) => printer.id === printerId)?.avgPowerW;

  const missing: MissingParam[] = [];
  if (energyPricePerKwh === null) missing.push('energyPricePerKwh');
  if (printerPowerW === undefined || !Number.isFinite(printerPowerW) || printerPowerW <= 0) {
    missing.push(printerId === CUSTOM_PRINTER_ID ? 'customPowerW' : 'printerId');
  }
  if (printerCost === null) missing.push('printerCost');
  if (printerLifeHours === null || !Number.isFinite(printerLifeHours) || printerLifeHours <= 0) {
    missing.push('printerLifeHours');
  }
  if (filamentPricePerKg === null) missing.push('filamentPricePerKg');
  if (purgePerColorSwapG === null) missing.push('purgePerColorSwapG');
  if (laborRatePerHour === null) missing.push('laborRatePerHour');

  if (
    missing.length > 0 ||
    energyPricePerKwh === null ||
    printerPowerW === undefined ||
    printerCost === null ||
    printerLifeHours === null ||
    filamentPricePerKg === null ||
    purgePerColorSwapG === null ||
    laborRatePerHour === null
  ) {
    return missing;
  }

  return {
    energyPricePerKwh,
    printerPowerW,
    printerCost,
    printerLifeHours,
    filamentPricePerKg,
    purgePerColorSwapG,
    laborRatePerHour,
    failureRate,
  };
}
