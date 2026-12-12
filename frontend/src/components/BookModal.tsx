import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { calculateTotal, formatDateTime, formatPrice } from '../lib/format';
import type { Booking, EventItem } from '../types';
import { Modal } from './Modal';
import { TicketView } from './TicketView';
import { useToast } from './Toast';
import { btnPrimary, btnSecondary, inputClass } from './ui';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  /** Called after a booking or a refused attempt, because seat counts on the page may be stale. */
  onChanged: () => void;
}

export function BookModal({ event, onClose, onChanged }: BookModalProps) {
  const toast = useToast();
  const inputId = useId();
  const [value, setValue] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const tickets = Number(value);
  const valid = value.trim() !== '' && Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;

  const step = (delta: number) => {
    const current = Number.isInteger(tickets) ? tickets : 1;
    setValue(String(Math.min(event.seatsAvailable, Math.max(1, current + delta))));
  };

  async function confirm() {
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      const booking = await bookingsApi.book(event.id, tickets);
      toast.success(`Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for ${event.name}`);
      setConfirmed(booking);
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  if (confirmed) {
    return (
      <Modal title="Booking confirmed 🎉" onClose={onClose} size="lg">
        <p className="mb-4 text-sm text-slate-600">
          Your reference is <strong className="font-mono">{confirmed.reference}</strong>. You can find this ticket any
          time under My Bookings.
        </p>
        <TicketView booking={confirmed} />
        <div className="no-print mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" className={btnSecondary} onClick={() => window.print()}>
            Print ticket
          </button>
          <Link to="/bookings" className={btnSecondary} onClick={onClose}>
            View my bookings
          </Link>
          <button type="button" className={btnPrimary} onClick={onClose}>
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <p className="text-sm text-slate-500">
        {event.venue} · {formatDateTime(event.startsAt)}
      </p>

      <label htmlFor={inputId} className="mt-5 block text-sm font-medium text-slate-700">
        Number of tickets
      </label>
      <div className="mt-1 flex items-center gap-2">
        <button type="button" aria-label="Remove one ticket" className={btnSecondary} onClick={() => step(-1)}>
          −
        </button>
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={1}
          max={event.seatsAvailable}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={`${inputClass} text-center`}
        />
        <button type="button" aria-label="Add one ticket" className={btnSecondary} onClick={() => step(1)}>
          +
        </button>
      </div>
      {!valid && (
        <p className="mt-2 text-xs text-rose-600">
          {event.seatsAvailable === 0
            ? 'This event just sold out.'
            : `Choose between 1 and ${event.seatsAvailable} tickets.`}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
        <span className="text-sm text-slate-600">Total</span>
        <span className="text-xl font-bold text-slate-900">{formatPrice(valid ? calculateTotal(event.price, tickets) : 0)}</span>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className={btnSecondary} onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className={btnPrimary} onClick={confirm} disabled={!valid || busy}>
          {busy ? 'Booking…' : 'Confirm booking'}
        </button>
      </div>
    </Modal>
  );
}
