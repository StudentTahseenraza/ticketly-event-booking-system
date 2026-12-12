import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { BookingCard } from '../components/BookingCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorState } from '../components/StatusViews';
import { TicketModal } from '../components/TicketModal';
import { useToast } from '../components/Toast';
import { btnPrimary, cardClass } from '../components/ui';
import { useNow } from '../hooks/useNow';
import { bookingGroup, computeBookingStats } from '../lib/bookingStats';
import { formatPrice } from '../lib/format';
import type { Booking, ListState } from '../types';

type Tab = 'all' | 'upcoming' | 'past' | 'cancelled';
const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
];

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={`${cardClass} p-4`}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export function MyBookingsPage() {
  const toast = useToast();
  const now = useNow();
  const [state, setState] = useState<ListState<Booking>>({ status: 'loading', items: [] });
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [ticket, setTicket] = useState<Booking | null>(null);
  const [tab, setTab] = useState<Tab>('all');

  const load = useCallback(async () => {
    try {
      setState({ status: 'ready', items: await bookingsApi.mine() });
    } catch (err) {
      setState({ status: 'error', items: [], error: errorMessage(err) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmCancel() {
    if (!toCancel) return;
    try {
      const updated = await bookingsApi.cancel(toCancel.id);
      setState((s) => ({ ...s, items: s.items.map((b) => (b.id === updated.id ? updated : b)) }));
      toast.success('Booking cancelled. Your tickets were released.');
    } catch (err) {
      toast.error(errorMessage(err));
      await load(); // the booking may have changed (e.g. the event started)
    }
    setToCancel(null);
  }

  const stats = computeBookingStats(state.items, now);
  const count = (t: Tab) => (t === 'all' ? state.items.length : stats[t]);
  const visible = tab === 'all' ? state.items : state.items.filter((b) => bookingGroup(b, now) === tab);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">My bookings</h1>
        <p className="text-sm text-slate-500">Your tickets, newest first.</p>
      </header>

      {state.status === 'error' ? (
        <ErrorState message={state.error ?? 'Could not load your bookings.'} onRetry={() => void load()} />
      ) : state.status === 'loading' ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : state.items.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="When you book tickets they will show up here."
          action={<Link to="/" className={btnPrimary}>Browse events</Link>}
        />
      ) : (
        <>
          <section aria-label="Booking summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total spent" value={stats.totalSpent === 0 ? '₹0' : formatPrice(stats.totalSpent)} />
            <StatCard label="Tickets bought" value={stats.ticketsBought} />
            <StatCard label="Upcoming" value={stats.upcoming} />
            <StatCard label="Past" value={stats.past} />
          </section>

          <div role="tablist" aria-label="Filter bookings" className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => setTab(t.value)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  tab === t.value ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50'
                }`}
              >
                {t.label} <span className="opacity-70">({count(t.value)})</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <EmptyState title="Nothing here" description="No bookings in this tab." />
          ) : (
            <div className="space-y-4">
              {visible.map((b) => (
                <BookingCard key={b.id} booking={b} onCancel={setToCancel} onViewTicket={setTicket} />
              ))}
            </div>
          )}
        </>
      )}

      {ticket && <TicketModal booking={ticket} onClose={() => setTicket(null)} />}
      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          danger
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          message={
            <p>
              You are cancelling <strong>{toCancel.tickets}</strong> ticket{toCancel.tickets === 1 ? '' : 's'} for{' '}
              <strong>{toCancel.event?.name}</strong>. The seats will be released for other people.
            </p>
          }
          onConfirm={confirmCancel}
          onClose={() => setToCancel(null)}
        />
      )}
    </div>
  );
}
