import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { EMPTY_FILTERS, validateFilters } from '../lib/filters';
import { CATEGORIES, type SearchFilters } from '../types';
import { Field, SelectField } from './Field';
import { btnGhost, btnPrimary, btnSecondary, cardClass } from './ui';

/** How long to wait after the last change before searching automatically. */
const DEBOUNCE_MS = 350;

const keyOf = (f: SearchFilters): string => JSON.stringify(f);

interface SearchBarProps {
  onSearch: (filters: SearchFilters) => void;
  /** The filters currently applied by the page. When they change from outside (e.g. a chip is removed) the form follows. */
  value?: SearchFilters;
}

export function SearchBar({ onSearch, value }: SearchBarProps) {
  const [draft, setDraft] = useState<SearchFilters>(value ?? EMPTY_FILTERS);
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The filters most recently sent to (or received from) the page, so identical ones are not searched twice.
  const lastSent = useRef(keyOf(value ?? EMPTY_FILTERS));

  const bind =
    (key: keyof SearchFilters) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setDraft((d) => ({ ...d, [key]: e.target.value }));

  function send(filters: SearchFilters) {
    lastSent.current = keyOf(filters);
    onSearch(filters);
  }

  // Follow changes made outside this form (removing a filter chip).
  useEffect(() => {
    if (!value || keyOf(value) === lastSent.current) return;
    lastSent.current = keyOf(value);
    setDraft(value);
    setError(null);
  }, [value]);

  // Live filtering: search shortly after the user stops changing something.
  useEffect(() => {
    if (keyOf(draft) === lastSent.current) return;
    const timer = setTimeout(() => {
      if (keyOf(draft) === lastSent.current) return; // already searched (e.g. the Search button was pressed)
      const problem = validateFilters(draft);
      setError(problem);
      if (!problem) send(draft);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const problem = validateFilters(draft);
    setError(problem);
    if (!problem) send({ ...draft }); // a fresh object, so pressing Search always reloads
  }

  function reset() {
    setDraft(EMPTY_FILTERS);
    setError(null);
    send(EMPTY_FILTERS);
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
