import type { SearchFilters } from '../types';

export const EMPTY_FILTERS: SearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

/** Returns a message for the first problem, or null if the filters are fine to send. */
export function validateFilters(f: SearchFilters): string | null {
  const min = f.minPrice === '' ? null : Number(f.minPrice);
  const max = f.maxPrice === '' ? null : Number(f.maxPrice);

  if ((min !== null && !(min >= 0)) || (max !== null && !(max >= 0))) return 'Prices must be zero or more.';
  if (min !== null && max !== null && min > max) return 'Minimum price cannot exceed maximum price.';
  if (f.startDate && f.endDate && f.startDate > f.endDate) return 'The start date cannot be after the end date.';
  return null;
}
