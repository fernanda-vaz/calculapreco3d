import { ENERGY_TARIFFS } from './energyTariffs';
import { PRINTERS } from './printers';
import type { Params } from './types';

export function energyDefaultsForState(stateUf: string | null): Pick<Params, 'stateUf' | 'energyPricePerKwh' | 'energyPriceEdited'> {
  const tariff = ENERGY_TARIFFS.find(({ uf }) => uf === stateUf);
  return {
    stateUf: tariff?.uf ?? null,
    energyPricePerKwh: tariff?.avgPricePerKwh ?? null,
    energyPriceEdited: false,
  };
}

export function findPrinter(printerId: string | null) {
  return PRINTERS.find(({ id }) => id === printerId);
}
