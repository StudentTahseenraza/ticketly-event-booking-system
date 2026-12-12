import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { SearchBar } from '../components/SearchBar';
import { EmptyState, ErrorState, SkeletonCards } from '../components/StatusViews';
import { useNow } from '../hooks/useNow';
import { EMPTY_FILTERS } from '../lib/filters';
import type { EventItem, ListState, SearchFilters } from '../types';

export function EventsPage() {
  const { user } = useAuth();
  const now = useNow();
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [state, setState] = useState<ListState<EventItem>>({ status: 'loading', items: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false; // ignore answers to superseded searches
    setState((s) => ({ ...s, status: 'loading' }));
    eventsApi.search(filters).then(
      (items) => !cancelled && setState({ status: 'ready', items }),
      (err) => !cancelled && setState({ status: 'error', items: [], error: errorMessage(err) }),
    );
    return () => {
      cancelled = true;
    };
  }, [filters, reloadKey]);

  // Always use the freshest copy of the event, so seat counts in the modal are current.
  const selected = state.items.find((e) => e.id === selectedId) ?? null;
  const firstName = user?.name.split(' ')[0];

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-indigo-600 bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-10 text-white shadow-lg sm:px-10">
        <p className="text-sm font-medium text-indigo-100">Hi {firstName} 👋</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Find your next experience</h1>
        <p className="mt-2 max-w-xl text-indigo-100">Concerts, conferences, sports and theatre. Pick an event, choose your tickets, done.</p>
      </section>

      <SearchBar onSearch={setFilters} />

      <section aria-label="Upcoming events">
        {state.status === 'error' ? (
          <ErrorState message={state.error ?? 'Could not load events.'} onRetry={reload} />
        ) : state.status === 'loading' && state.items.length === 0 ? (
          <SkeletonCards />
        ) : state.items.length === 0 ? (
          <EmptyState
            title="No events found"
            description="Try different filters, or check back soon for new events."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {state.items.map((event) => (
              <EventCard key={event.id} event={event} now={now} onBook={(e) => setSelectedId(e.id)} />
            ))}
          </div>
        )}
      </section>

      {selected && <BookModal event={selected} onClose={() => setSelectedId(null)} onChanged={reload} />}
    </div>
  );
}
