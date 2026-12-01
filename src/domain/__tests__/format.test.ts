import { describe, expect, it } from 'vitest';
import { formatBRL, formatIsoMonth, formatPercent, formatSignedBRL, parseDecimal } from '@/domain/format';

describe('formatBRL', () => {
  it.each([
    [37.666, 'R$ 37,67'],
    [1234.5, 'R$ 1.234,50'],
    [-5, '-R$ 5,00'],
  ])('formats %s as %s', (amount, expected) => {
    expect(formatBRL(amount)).toBe(expected);
  });
});

describe('formatPercent', () => {
  it.each([
    [0.3, '30%'],
    [0.3294, '32,94%'],
    [-0.05, '-5%'],
  ])('formats the rate %s as %s', (rate, expected) => {
    expect(formatPercent(rate)).toBe(expected);
  });
});

describe('parseDecimal', () => {
  it.each([
    ['1,5', 1.5],
    ['1.5', 1.5],
    ['1.234', 1234],
    ['5.000', 5000],
    ['4.249', 4249],
    ['1.234.567', 1234567],
    ['0.125', 0.125],
    ['1.2345', 1.2345],
    ['12.50', 12.5],
    ['  -1.234,56  ', -1234.56],
    [',5', 0.5],
    ['0', 0],
  ])('parses %j as %s', (input, expected) => {
    expect(parseDecimal(input)).toBe(expected);
  });

  it.each(['', ' ', '-', '1,', '1,2,3', '12.34,56', '1,234.56', '1e3', '5 g', '9'.repeat(309)])(
    'rejects %j',
    (input) => expect(parseDecimal(input)).toBeNull(),
  );
});

describe('formatSignedBRL', () => {
  it.each([
    [11.3, '+R$ 11,30'],
    [-2.97, '−R$ 2,97'],
    [0, 'R$ 0,00'],
  ])('formats %s as %s', (amount, expected) => {
    expect(formatSignedBRL(amount)).toBe(expected);
  });
});

describe('formatIsoMonth', () => {
  it('shows the month and the year of a reference date without shifting time zones', () => {
    expect(formatIsoMonth('2026-11-27')).toBe('nov/2026');
    expect(formatIsoMonth('2027-01-01')).toBe('jan/2027');
  });
});
