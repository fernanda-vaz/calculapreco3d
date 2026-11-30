import type { EnergyTariff } from './types';

const referenceDate = '2026-11-27';
const sourceUrl = 'https://wattcerto.com.br/tarifas/';

export const ENERGY_TARIFFS: readonly EnergyTariff[] = [
  { uf: 'AC', name: 'Acre', avgPricePerKwh: 0.8297, referenceDate, sourceUrl },
  { uf: 'AL', name: 'Alagoas', avgPricePerKwh: 0.8514, referenceDate, sourceUrl },
  { uf: 'AP', name: 'Amapá', avgPricePerKwh: 0.8252, referenceDate, sourceUrl },
  { uf: 'AM', name: 'Amazonas', avgPricePerKwh: 0.8757, referenceDate, sourceUrl },
  { uf: 'BA', name: 'Bahia', avgPricePerKwh: 0.7983, referenceDate, sourceUrl },
  { uf: 'CE', name: 'Ceará', avgPricePerKwh: 0.7018, referenceDate, sourceUrl },
  { uf: 'DF', name: 'Distrito Federal', avgPricePerKwh: 0.8343, referenceDate, sourceUrl },
  { uf: 'ES', name: 'Espírito Santo', avgPricePerKwh: 0.8343, referenceDate, sourceUrl },
  { uf: 'GO', name: 'Goiás', avgPricePerKwh: 0.8684, referenceDate, sourceUrl },
  { uf: 'MA', name: 'Maranhão', avgPricePerKwh: 0.8888, referenceDate, sourceUrl },
  { uf: 'MT', name: 'Mato Grosso', avgPricePerKwh: 0.8994, referenceDate, sourceUrl },
  { uf: 'MS', name: 'Mato Grosso do Sul', avgPricePerKwh: 0.9391, referenceDate, sourceUrl },
  { uf: 'MG', name: 'Minas Gerais', avgPricePerKwh: 0.8306, referenceDate, sourceUrl },
  { uf: 'PA', name: 'Pará', avgPricePerKwh: 1.0432, referenceDate, sourceUrl },
  { uf: 'PB', name: 'Paraíba', avgPricePerKwh: 0.7097, referenceDate, sourceUrl },
  { uf: 'PR', name: 'Paraná', avgPricePerKwh: 0.7710, referenceDate, sourceUrl },
  { uf: 'PE', name: 'Pernambuco', avgPricePerKwh: 0.7989, referenceDate, sourceUrl },
  { uf: 'PI', name: 'Piauí', avgPricePerKwh: 0.9467, referenceDate, sourceUrl },
  { uf: 'RJ', name: 'Rio de Janeiro', avgPricePerKwh: 1.2007, referenceDate, sourceUrl },
  { uf: 'RN', name: 'Rio Grande do Norte', avgPricePerKwh: 0.7758, referenceDate, sourceUrl },
  { uf: 'RS', name: 'Rio Grande do Sul', avgPricePerKwh: 0.8439, referenceDate, sourceUrl },
  { uf: 'RO', name: 'Rondônia', avgPricePerKwh: 0.7624, referenceDate, sourceUrl },
  { uf: 'RR', name: 'Roraima', avgPricePerKwh: 0.7895, referenceDate, sourceUrl },
  { uf: 'SC', name: 'Santa Catarina', avgPricePerKwh: 0.7560, referenceDate, sourceUrl },
  { uf: 'SP', name: 'São Paulo', avgPricePerKwh: 0.8617, referenceDate, sourceUrl },
  { uf: 'SE', name: 'Sergipe', avgPricePerKwh: 0.8293, referenceDate, sourceUrl },
  { uf: 'TO', name: 'Tocantins', avgPricePerKwh: 0.9928, referenceDate, sourceUrl },
];
