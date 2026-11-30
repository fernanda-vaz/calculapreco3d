const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const percentFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  maximumFractionDigits: 2,
});

export function formatBRL(amount: number): string {
  return currencyFormatter.format(amount).replace(/\u00a0/g, ' ');
}

export function formatPercent(rate: number): string {
  return percentFormatter.format(rate);
}

export function parseDecimal(input: string): number | null {
  const text = input.trim();
  const isBrazilianDecimal = /^[+-]?(?:(?:\d+|\d{1,3}(?:\.\d{3})+))?,\d+$/.test(text);
  const isDotDecimal = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text);
  if (!isBrazilianDecimal && !isDotDecimal) return null;

  const normalized = isBrazilianDecimal ? text.replace(/\./g, '').replace(',', '.') : text;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}
