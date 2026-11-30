export type PowerBasis = 'fabricante' | 'terceiros' | 'estimativa';

export type Printer = {
  id: string;
  brand: string;
  model: string;
  avgPowerW: number;
  basis: PowerBasis;
  sourceUrl: string;
};

export type Params = {
  stateUf: string | null;
  energyPriceEdited: boolean;
  energyPricePerKwh: number | null;
  printerId: string | null;
  customPowerW: number | null;
  printerCost: number | null;
  printerLifeHours: number | null;
  filamentPricePerKg: number | null;
  purgePerColorSwapG: number | null;
  laborRatePerHour: number | null;
  failureRate: number;
  defaultTaxRate: number;
};

export type ResolvedParams = {
  energyPricePerKwh: number;
  printerPowerW: number;
  printerCost: number;
  printerLifeHours: number;
  filamentPricePerKg: number;
  purgePerColorSwapG: number;
  laborRatePerHour: number;
  failureRate: number;
};

export type FeeTier = {
  id: string;
  minPrice: number;
  maxPrice: number | null;
  commission: number;
  fixedFee: number;
};

export type Channel = {
  id: string;
  name: string;
  kind: 'marketplace' | 'presencial';
  enabled: boolean;
  tiers: FeeTier[];
  note?: string;
};

export type Piece = {
  id: string;
  name: string;
  printHours: number;
  netWeightG: number;
  colorSwaps: number;
  postProcessMin: number;
  filamentPricePerKg?: number;
  margin: number;
  /** Record of the tax in force when the piece was saved. Calculations use Params.defaultTaxRate. */
  taxRate: number;
  preferredChannelId?: string;
  updatedAt: string;
  extras: PieceExtra[];
};

export type EnergyTariff = {
  uf: string;
  name: string;
  avgPricePerKwh: number;
  referenceDate: string;
  sourceUrl: string;
};

export type ExtraGroup = 'embalagem' | 'ferragens' | 'adesivos' | 'acabamento';

export type ExtraItem = {
  id: string;
  name: string;
  group: ExtraGroup;
  unit: 'unidade' | 'aplicacao';
};

export type PieceExtra = {
  extraId: string;
  customName?: string;
  quantity: number;
  unitCost: number;
};
