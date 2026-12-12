import { useState, type FormEvent } from 'react';
import { errorMessage } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { EventItem } from '../types';
import { Field } from './Field';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { btnPrimary, btnSecondary } from './ui';

export function AddSeatsModal({ event, onClose, onSaved }: { event: EventItem; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const seats = Number(value);
    if (value.trim() === '' || !Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of seats, at least 1.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await eventsApi.addSeats(event.id, seats);
      toast.success(`Added ${seats} seats. ${updated.name} now has ${updated.seatsAvailable}.`);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Add seats" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">
        {event.name} currently has <strong>{event.seatsAvailable}</strong> seats available.
      </p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Seats to add" type="number" min={1} step={1} value={value} onChange={(e) => setValue(e.target.value)} />
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" className={btnSecondary} onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            Add seats
          </button>
        </div>
      </form>
    </Modal>
  );
}
