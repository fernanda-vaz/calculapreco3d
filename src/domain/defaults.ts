import type { Channel, FeeTier, Params } from './types';

export const MIN_MARGIN = 0.1;
export const DEFAULT_MARGIN = 0.3;
export const CHANNEL_FEES_REFERENCE_DATE = '2026-11-30';

export const DEFAULT_PARAMS: Params = {
  stateUf: null,
  energyPriceEdited: false,
  energyPricePerKwh: null,
  printerId: null,
  customPowerW: null,
  printerCost: null,
  printerLifeHours: null,
  filamentPricePerKg: null,
  purgePerColorSwapG: null,
  laborRatePerHour: null,
  failureRate: 0.05,
  defaultTaxRate: 0,
};

type TierValues = [minPrice: number, maxPrice: number | null, commission: number, fixedFee: number];

function createTiers(channelId: string, values: TierValues[]): FeeTier[] {
  return values.map(([minPrice, maxPrice, commission, fixedFee]) => ({
    id: `${channelId}-${minPrice}`,
    minPrice,
    maxPrice,
    commission,
    fixedFee,
  }));
}

function mercadoLivreChannel(id: string, name: string, commission: number): Channel {
  return {
    id,
    name,
    kind: 'marketplace',
    enabled: true,
    note: 'Custo de envio para pacotes de até 0,3 kg por Coleta, Agência ou Full, com reputação verde ou conta sem reputação.',
    tiers: createTiers(id, [
      [0, 18.99, commission, 5.65],
      [19, 48.99, commission, 6.85],
      [49, 78.99, commission, 8.15],
      [79, 99.99, commission, 12.95],
      [100, 119.99, commission, 14.95],
      [120, 149.99, commission, 16.95],
      [150, 199.99, commission, 19.05],
      [200, null, commission, 21.65],
    ]),
  };
}

export const DEFAULT_CHANNELS: Channel[] = [
  mercadoLivreChannel('mercado-livre-classico', 'Mercado Livre Clássico', 0.12),
  mercadoLivreChannel('mercado-livre-premium', 'Mercado Livre Premium', 0.17),
  {
    id: 'shopee',
    name: 'Shopee',
    kind: 'marketplace',
    enabled: true,
    tiers: createTiers('shopee', [
      [0, 79.99, 0.2, 4.5],
      [80, 99.99, 0.14, 16],
      [100, 199.99, 0.14, 20],
      [200, null, 0.14, 26],
    ]),
  },
  {
    id: 'tiktok-shop',
    name: 'TikTok Shop',
    kind: 'marketplace',
    enabled: true,
    tiers: createTiers('tiktok-shop', [
      [0, 49.99, 0.1, 4],
      [50, null, 0.06, 6],
    ]),
  },
  {
    id: 'feira-livre',
    name: 'Feira livre',
    kind: 'presencial',
    enabled: true,
    tiers: createTiers('feira-livre', [[0, null, 0, 0]]),
  },
  {
    id: 'venda-direta',
    name: 'Venda direta',
    kind: 'presencial',
    enabled: true,
    tiers: createTiers('venda-direta', [[0, null, 0, 0]]),
  },
];
