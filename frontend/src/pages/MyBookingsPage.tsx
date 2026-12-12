import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { BookingCard } from '../components/BookingCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorState } from '../components/StatusViews';
import { useToast } from '../components/Toast';
import { btnPrimary } from '../components/ui';
import type { Booking, ListState } from '../types';

export function MyBookingsPage() {
  const toast = useToast();
  const [state, setState] = useState<ListState<Booking>>({ status: 'loading', items: [] });
  const [toCancel, setToCancel] = useState<Booking | null>(null);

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
        <div className="space-y-4">
          {state.items.map((b) => (
            <BookingCard key={b.id} booking={b} onCancel={setToCancel} />
          ))}
        </div>
      )}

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
