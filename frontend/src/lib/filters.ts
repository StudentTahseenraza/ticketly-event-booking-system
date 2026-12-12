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

export interface FilterChip {
  key: keyof SearchFilters;
  label: string;
}

const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** One removable chip for every filter that is currently set. */
export function describeFilters(f: SearchFilters): FilterChip[] {
  const chips: FilterChip[] = [];
  if (f.name.trim()) chips.push({ key: 'name', label: `Name: ${f.name.trim()}` });
  if (f.category) chips.push({ key: 'category', label: capitalise(f.category) });
  if (f.venue.trim()) chips.push({ key: 'venue', label: `Venue: ${f.venue.trim()}` });
  if (f.startDate) chips.push({ key: 'startDate', label: `From ${f.startDate}` });
  if (f.endDate) chips.push({ key: 'endDate', label: `To ${f.endDate}` });
  if (f.minPrice !== '') chips.push({ key: 'minPrice', label: `Min ₹${f.minPrice}` });
  if (f.maxPrice !== '') chips.push({ key: 'maxPrice', label: `Max ₹${f.maxPrice}` });
  return chips;
}
