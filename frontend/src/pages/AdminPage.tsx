import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AdminStats } from '../components/AdminStats';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventBookingsModal } from '../components/EventBookingsModal';
import { EventFormModal } from '../components/EventFormModal';
import { EmptyState, ErrorState } from '../components/StatusViews';
import { useToast } from '../components/Toast';
import { btnGhost, btnPrimary, cardClass } from '../components/ui';
import { formatDateTime, formatPrice } from '../lib/format';
import type { EventItem, ListState } from '../types';

export function AdminPage() {
  const toast = useToast();
  const [state, setState] = useState<ListState<EventItem>>({ status: 'loading', items: [] });
  const [editor, setEditor] = useState<{ event?: EventItem } | null>(null); // {} = create, {event} = edit
  const [seatsFor, setSeatsFor] = useState<EventItem | null>(null);
  const [toDelete, setToDelete] = useState<EventItem | null>(null);
  const [bookingsFor, setBookingsFor] = useState<EventItem | null>(null);
  const [statsKey, setStatsKey] = useState(0);

  const load = useCallback(async () => {
    try {
      setState({ status: 'ready', items: (await eventsApi.search({}, { limit: 100 })).events });
      setStatsKey((k) => k + 1); // the dashboard numbers may have changed too
    } catch (err) {
      setState({ status: 'error', items: [], error: errorMessage(err) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await eventsApi.remove(toDelete.id);
      toast.success(`Deleted ${toDelete.name}`);
    } catch (err) {
      toast.error(errorMessage(err)); // e.g. the event still has confirmed bookings
    }
    setToDelete(null);
    await load();
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage events</h1>
          <p className="text-sm text-slate-500">Upcoming events. Seat counts change through bookings and “Add seats”.</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setEditor({})}>
          New event
        </button>
      </header>

      <AdminStats refreshKey={statsKey} />

      {state.status === 'error' ? (
        <ErrorState message={state.error ?? 'Could not load events.'} onRetry={() => void load()} />
      ) : state.status === 'loading' ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" aria-busy="true" aria-label="Loading" />
      ) : state.items.length === 0 ? (
        <EmptyState title="No upcoming events" description="Create the first one." />
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Code</th>
                <th scope="col" className="px-4 py-3">Event</th>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Price</th>
                <th scope="col" className="px-4 py-3">Seats</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.items.map((event) => (
                <tr key={event.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{event.code}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{event.name}</p>
                    <p className="text-xs text-slate-500">{event.venue} · {event.category}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDateTime(event.startsAt)}</td>
                  <td className="px-4 py-3">{formatPrice(event.price)}</td>
                  <td className="px-4 py-3">{event.seatsAvailable}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" className={btnGhost} aria-label={`View bookings for ${event.name}`} onClick={() => setBookingsFor(event)}>
                      Bookings
                    </button>
                    <button type="button" className={btnGhost} aria-label={`Edit ${event.name}`} onClick={() => setEditor({ event })}>
                      Edit
                    </button>
                    <button type="button" className={btnGhost} aria-label={`Add seats to ${event.name}`} onClick={() => setSeatsFor(event)}>
                      Add seats
                    </button>
                    <button
                      type="button"
                      className={`${btnGhost} text-rose-600 hover:bg-rose-50`}
                      aria-label={`Delete ${event.name}`}
                      onClick={() => setToDelete(event)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {bookingsFor && <EventBookingsModal event={bookingsFor} onClose={() => setBookingsFor(null)} />}
      {editor && <EventFormModal event={editor.event} onClose={() => setEditor(null)} onSaved={() => void load()} />}
      {seatsFor && <AddSeatsModal event={seatsFor} onClose={() => setSeatsFor(null)} onSaved={() => void load()} />}
      {toDelete && (
        <ConfirmDialog
          title="Delete this event?"
          danger
          confirmLabel="Delete event"
          message={
            <p>
              <strong>{toDelete.name}</strong> will be removed permanently. Events with confirmed bookings cannot be deleted.
            </p>
          }
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
