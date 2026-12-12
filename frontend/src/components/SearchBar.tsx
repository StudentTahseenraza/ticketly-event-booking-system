import { useState, type ChangeEvent, type FormEvent } from 'react';
import { EMPTY_FILTERS, validateFilters } from '../lib/filters';
import { CATEGORIES, type SearchFilters } from '../types';
import { Field, SelectField } from './Field';
import { btnGhost, btnPrimary, btnSecondary, cardClass } from './ui';

export function SearchBar({ onSearch }: { onSearch: (filters: SearchFilters) => void }) {
  const [draft, setDraft] = useState<SearchFilters>(EMPTY_FILTERS);
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bind =
    (key: keyof SearchFilters) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setDraft((d) => ({ ...d, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const problem = validateFilters(draft);
    setError(problem);
    if (!problem) onSearch(draft);
  }

  function reset() {
    setDraft(EMPTY_FILTERS);
    setError(null);
    onSearch(EMPTY_FILTERS);
  }

  return (
    <form onSubmit={submit} noValidate role="search" className={`${cardClass} space-y-4 p-4 sm:p-5`}>
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto_auto] sm:items-end">
        <Field label="Event name" placeholder="Search by name…" value={draft.name} onChange={bind('name')} />
        <SelectField label="Category" value={draft.category} onChange={bind('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="capitalize">
              {c}
            </option>
          ))}
        </SelectField>
        <button type="submit" className={btnPrimary}>
          Search
        </button>
        <button type="button" className={btnSecondary} onClick={reset}>
          Reset
        </button>
      </div>

      <button type="button" className={btnGhost} aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
        {showMore ? 'Fewer filters' : 'More filters'}
      </button>

      {showMore && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Venue" value={draft.venue} onChange={bind('venue')} />
          <Field label="From date" type="date" value={draft.startDate} onChange={bind('startDate')} />
          <Field label="To date" type="date" value={draft.endDate} onChange={bind('endDate')} />
          <Field label="Min price" type="number" min={0} inputMode="decimal" value={draft.minPrice} onChange={bind('minPrice')} />
          <Field label="Max price" type="number" min={0} inputMode="decimal" value={draft.maxPrice} onChange={bind('maxPrice')} />
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </form>
  );
}
