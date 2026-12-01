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

/** Profit or loss with an explicit sign, so color is never the only cue: "+R$ 11,30", "−R$ 2,97". */
export function formatSignedBRL(amount: number): string {
  if (amount < 0) return `−${formatBRL(-amount)}`;
  return amount > 0 ? `+${formatBRL(amount)}` : formatBRL(amount);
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

const decimalFormatters = new Map<string, Intl.NumberFormat>();

export function formatDecimal(value: number, maximumFractionDigits = 2, minimumFractionDigits = 0): string {
  const key = `${minimumFractionDigits}:${maximumFractionDigits}`;
  let formatter = decimalFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat('pt-BR', { minimumFractionDigits, maximumFractionDigits });
    decimalFormatters.set(key, formatter);
  }
  return formatter.format(value);
}

/** Formats a calendar date written as YYYY-MM-DD, without shifting it across time zones. */
export function formatIsoDate(isoDate: string): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
    .format(new Date(`${isoDate}T00:00:00Z`));
}

/** Month and year of a calendar date written as YYYY-MM-DD: "2026-11-27" becomes "nov/2026". */
export function formatIsoMonth(isoDate: string): string {
  const parts = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    .formatToParts(new Date(`${isoDate}T00:00:00Z`));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('month').replace('.', '')}/${part('year')}`;
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(date);
}
