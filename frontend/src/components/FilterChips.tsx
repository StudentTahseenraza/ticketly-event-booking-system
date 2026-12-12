import { describeFilters } from '../lib/filters';
import type { SearchFilters } from '../types';

/** Removable chips for the filters that are currently applied. */
export function FilterChips({ filters, onRemove }: { filters: SearchFilters; onRemove: (key: keyof SearchFilters) => void }) {
  const chips = describeFilters(filters);
  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <li key={chip.key}>
          <button
            type="button"
            aria-label={`Remove filter ${chip.label}`}
            onClick={() => onRemove(chip.key)}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {chip.label}
            <span aria-hidden="true">×</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
