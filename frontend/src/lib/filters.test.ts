import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, validateFilters } from './filters';

describe('validateFilters', () => {
  it('accepts empty filters', () => expect(validateFilters(EMPTY_FILTERS)).toBeNull());

  it('accepts a valid price and date range', () => {
    expect(
      validateFilters({ ...EMPTY_FILTERS, minPrice: '100', maxPrice: '500', startDate: '2027-01-01', endDate: '2027-02-01' }),
    ).toBeNull();
  });

  it('rejects min price above max price', () => {
    expect(validateFilters({ ...EMPTY_FILTERS, minPrice: '900', maxPrice: '100' })).toMatch(/minimum price/i);
  });

  it('rejects negative or non-numeric prices', () => {
    expect(validateFilters({ ...EMPTY_FILTERS, minPrice: '-5' })).toMatch(/zero or more/i);
    expect(validateFilters({ ...EMPTY_FILTERS, maxPrice: 'abc' })).toMatch(/zero or more/i);
  });

  it('rejects a start date after the end date', () => {
    expect(validateFilters({ ...EMPTY_FILTERS, startDate: '2027-03-01', endDate: '2027-02-01' })).toMatch(/start date/i);
  });
});
