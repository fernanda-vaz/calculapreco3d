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
  // In pt-BR a dot followed by exactly three digits groups thousands: "5.000" is five thousand.
  const isGroupedInteger = /^[+-]?[1-9]\d{0,2}(?:\.\d{3})+$/.test(text);
  const isDotDecimal = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text);
  if (!isBrazilianDecimal && !isGroupedInteger && !isDotDecimal) return null;

  const normalized = isBrazilianDecimal || isGroupedInteger
    ? text.replace(/\./g, '').replace(',', '.')
    : text;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function formatDecimal(value: number, maximumFractionDigits = 2, minimumFractionDigits = 0): string {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits, maximumFractionDigits }).format(value);
}

/** Formats a calendar date written as YYYY-MM-DD, without shifting it across time zones. */
export function formatIsoDate(isoDate: string): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
    .format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(date);
}
