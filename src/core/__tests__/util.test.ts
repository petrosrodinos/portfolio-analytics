import { describe, expect, it } from 'vitest';
import { findHeader, parseDate, parseNumber } from '../util';

describe('parseNumber', () => {
  it.each([
    [12.5, 12.5],
    ['6 668.42', 6668.42],
    ['1,234.50', 1234.5],
    ['1.234,50', 1234.5],
    ['-0.84', -0.84],
    ['12,5', 12.5],
    ['1,000', 1000],
    ['$ 160.14', 160.14],
  ])('%s → %s', (input, expected) => {
    expect(parseNumber(input)).toBeCloseTo(expected, 6);
  });

  it('returns NaN for empty input', () => {
    expect(parseNumber(null)).toBeNaN();
    expect(parseNumber('')).toBeNaN();
  });
});

describe('parseDate', () => {
  it('reads day-first dates with time', () => {
    expect(parseDate('05/03/2024 14:07:09')).toBe('2024-03-05T14:07:09');
  });
  it('reads ISO dates', () => {
    expect(parseDate('2024-03-05')).toBe('2024-03-05T00:00:00');
  });
  it('reads Excel serial numbers', () => {
    expect(parseDate(45356)).toBe('2024-03-05T00:00:00');
  });
  it('returns null for text that is not a date', () => {
    expect(parseDate('total')).toBeNull();
  });
});

describe('findHeader', () => {
  const cols = { date: ['date'], amount: ['amount', 'sum'], note: ['comment'] };
  it('finds the header below title rows, ignoring case and spaces', () => {
    const rows = [['Report'], [], ['  Date ', 'Comment', 'SUM']];
    expect(findHeader(rows, cols, ['date', 'amount'])).toEqual({ row: 2, cols: { date: 0, note: 1, amount: 2 } });
  });
  it('returns null when a required column is missing', () => {
    expect(findHeader([['Date', 'Comment']], cols, ['date', 'amount'])).toBeNull();
  });
});
