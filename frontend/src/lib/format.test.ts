import { describe, expect, it } from 'vitest';
import { calculateTotal, formatPrice, fromLocalInputValue, toLocalInputValue } from './format';

describe('calculateTotal', () => {
  it('multiplies and rounds to 2 decimals', () => {
    expect(calculateTotal(19.99, 3)).toBe(59.97);
    expect(calculateTotal(1500, 2)).toBe(3000);
  });
});

describe('formatPrice', () => {
  it('shows Free for a zero price', () => expect(formatPrice(0)).toBe('Free'));
  it('groups thousands in rupees', () => expect(formatPrice(1500)).toBe('₹1,500'));
  it('keeps paise when present', () => expect(formatPrice(19.99)).toBe('₹19.99'));
});

describe('datetime-local conversion', () => {
  it('round-trips an ISO instant through the local input value', () => {
    const iso = '2027-01-15T18:30:00.000Z';
    expect(fromLocalInputValue(toLocalInputValue(iso))).toBe(iso);
  });

  it('produces the yyyy-MM-ddTHH:mm shape inputs expect', () => {
    expect(toLocalInputValue('2027-01-15T18:30:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
