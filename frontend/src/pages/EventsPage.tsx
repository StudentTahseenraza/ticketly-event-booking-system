import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { EventDetailsModal } from '../components/EventDetailsModal';
import { FilterChips } from '../components/FilterChips';
import { SearchBar } from '../components/SearchBar';
import { EmptyState, ErrorState, SkeletonCards } from '../components/StatusViews';
import { useToast } from '../components/Toast';
import { btnSecondary, inputClass } from '../components/ui';
import { useNow } from '../hooks/useNow';
import { EMPTY_FILTERS } from '../lib/filters';
import { SORT_OPTIONS, sortParams, type SortKey } from '../lib/sort';
import type { EventItem, SearchFilters } from '../types';
import { useWishlist } from '../wishlist/WishlistContext';

const PAGE_SIZE = 9;
const MAX_LIMIT = 100;
const VIEW_KEY = 'ticketing.view';
type View = 'grid' | 'list';

interface PageState {
  status: 'loading' | 'ready' | 'error';
  items: EventItem[];
  total: number;
  error?: string;
  loadingMore: boolean;
}

function initialView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

export function EventsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const wishlist = useWishlist();
  const now = useNow();

  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [sortKey, setSortKey] = useState<SortKey>('soonest');
  const [view, setView] = useState<View>(initialView);
  const [state, setState] = useState<PageState>({ status: 'loading', items: [], total: 0, loadingMore: false });
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);

  // How many events the next full fetch asks for: one page normally, everything loaded so far after a reload.
  const limitRef = useRef(PAGE_SIZE);
  const loadedRef = useRef(0);
  loadedRef.current = state.items.length;

  const applyFilters = useCallback((next: SearchFilters) => {
    limitRef.current = PAGE_SIZE;
    setFilters(next);
  }, []);

  const changeSort = (key: SortKey) => {
    limitRef.current = PAGE_SIZE;
    setSortKey(key);
  };

  const reload = useCallback(() => {
    limitRef.current = Math.min(MAX_LIMIT, Math.max(PAGE_SIZE, loadedRef.current));
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false; // ignore answers to superseded searches
    setState((s) => ({ ...s, status: 'loading' }));
    eventsApi.search(filters, { ...sortParams(sortKey), page: 1, limit: limitRef.current }).then(
      (res) => !cancelled && setState({ status: 'ready', items: res.events, total: res.total, loadingMore: false }),
      (err) =>
        !cancelled && setState({ status: 'error', items: [], total: 0, error: errorMessage(err), loadingMore: false }),
    );
    return () => {
      cancelled = true;
    };
  }, [filters, sortKey, reloadKey]);

  const hasMore = state.items.length < state.total;

  async function loadMore() {
    if (state.loadingMore || !hasMore) return;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const page = Math.floor(state.items.length / PAGE_SIZE) + 1;
      const res = await eventsApi.search(filters, { ...sortParams(sortKey), page, limit: PAGE_SIZE });
      setState((s) => ({
        ...s,
        items: [...s.items, ...res.events.filter((e) => !s.items.some((x) => x.id === e.id))],
        total: res.total,
        loadingMore: false,
      }));
    } catch (err) {
      toast.error(errorMessage(err));
      setState((s) => ({ ...s, loadingMore: false }));
    }
  }

  // Infinite scroll: load the next page when the sentinel below the list comes into view.
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sentinel.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMoreRef.current();
      },
      { rootMargin: '300px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, state.status]);

  const chooseView = (next: View) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* ignore */
    }
  };

  // Always use the freshest copy of the event, so seat counts in the dialogs are current.
  const selected = state.items.find((e) => e.id === selectedId) ?? null;
  const details = state.items.find((e) => e.id === detailsId) ?? null;
  const firstName = user?.name.split(' ')[0];

  const saveProps = (event: EventItem) =>
    wishlist.enabled ? { saved: wishlist.ids.has(event.id), onToggleSave: () => void wishlist.toggle(event) } : {};

  return (
    <div className="space-y-6">
      
<section className="rounded-3xl bg-indigo-600 bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-10 text-white shadow-lg sm:px-10">
  <p className="text-sm font-medium text-white/90">
    Hi {firstName} 👋
  </p>

  <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">
    Find your next experience
  </h1>

  <p className="mt-2 max-w-xl text-white/95">
    Concerts, conferences, sports and theatre. Pick an event, choose your tickets, done.
  </p>
</section>


      <SearchBar onSearch={applyFilters} value={filters} />
      <FilterChips filters={filters} onRemove={(key) => applyFilters({ ...filters, [key]: '' })} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-slate-600">
          {state.status === 'error'
            ? ''
            : state.status === 'loading' && state.items.length === 0
              ? 'Loading events…'
              : `${state.total} event${state.total === 1 ? '' : 's'} found`}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="sr-only">
            Sort events
          </label>
          <select id="sort" className={`${inputClass} w-auto`} value={sortKey} onChange={(e) => changeSort(e.target.value as SortKey)}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <div role="group" aria-label="Layout" className="flex gap-1">
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
              className={`${btnSecondary} px-3 ${view === 'grid' ? 'ring-2 ring-indigo-500' : ''}`}
              onClick={() => chooseView('grid')}
            >
              ▦
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === 'list'}
              className={`${btnSecondary} px-3 ${view === 'list' ? 'ring-2 ring-indigo-500' : ''}`}
              onClick={() => chooseView('list')}
            >
              ☰
            </button>
          </div>
        </div>
      </div>

      <section aria-label="Upcoming events">
        {state.status === 'error' ? (
          <ErrorState message={state.error ?? 'Could not load events.'} onRetry={reload} />
        ) : state.status === 'loading' && state.items.length === 0 ? (
          <SkeletonCards />
        ) : state.items.length === 0 ? (
          <EmptyState title="No events found" description="Try different filters, or check back soon for new events." />
        ) : (
          <>
            <div className={view === 'grid' ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-4'}>
              {state.items.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  now={now}
                  layout={view}
                  onBook={(e) => setSelectedId(e.id)}
                  onDetails={(e) => setDetailsId(e.id)}
                  {...saveProps(event)}
                />
              ))}
            </div>
            {hasMore && (
              <div ref={sentinel} className="mt-6 flex justify-center">
                <button type="button" className={btnSecondary} disabled={state.loadingMore} onClick={() => void loadMore()}>
                  {state.loadingMore ? 'Loading…' : 'Load more events'}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {details && (
        <EventDetailsModal
          event={details}
          now={now}
          onClose={() => setDetailsId(null)}
          onBook={(e) => {
            setDetailsId(null);
            setSelectedId(e.id);
          }}
          {...saveProps(details)}
        />
      )}
      {selected && <BookModal event={selected} onClose={() => setSelectedId(null)} onChanged={reload} />}
    </div>
  );
}
