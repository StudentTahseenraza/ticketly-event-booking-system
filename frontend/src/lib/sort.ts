import type { SearchOptions } from '../api/endpoints';

export const SORT_OPTIONS = [
  { value: 'soonest', label: 'Soonest first', sortBy: 'date', order: 'asc' },
  { value: 'latest', label: 'Latest first', sortBy: 'date', order: 'desc' },
  { value: 'price-asc', label: 'Price: low to high', sortBy: 'price', order: 'asc' },
  { value: 'price-desc', label: 'Price: high to low', sortBy: 'price', order: 'desc' },
  { value: 'seats', label: 'Most seats left', sortBy: 'seats', order: 'desc' },
] as const satisfies readonly (SearchOptions & { value: string; label: string })[];

export type SortKey = (typeof SORT_OPTIONS)[number]['value'];

export function sortParams(key: SortKey): Pick<SearchOptions, 'sortBy' | 'order'> {
  const option = SORT_OPTIONS.find((o) => o.value === key) ?? SORT_OPTIONS[0];
  return { sortBy: option.sortBy, order: option.order };
}
