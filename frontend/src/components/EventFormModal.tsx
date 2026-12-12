import { useState, type ChangeEvent, type FormEvent } from 'react';
import { errorMessage } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { fromLocalInputValue, toLocalInputValue } from '../lib/format';
import { CATEGORIES, type Category, type EventItem } from '../types';
import { Field, SelectField, TextareaField } from './Field';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { btnPrimary, btnSecondary } from './ui';

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

interface EventFormModalProps {
  /** Present when editing; absent when creating. */
  event?: EventItem;
  onClose: () => void;
  onSaved: () => void;
}

export function EventFormModal({ event, onClose, onSaved }: EventFormModalProps) {
  const toast = useToast();
  const editing = event !== undefined;
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: (event?.category ?? 'concert') as Category,
    startsAt: event ? toLocalInputValue(event.startsAt) : '',
    price: event ? String(event.price) : '',
    seats: '',
    description: event?.description ?? '',
    imageUrl: event?.imageUrl ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const bind =
    (key: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    const seats = Number(form.seats);

    const problem =
      !form.code.trim() || !form.name.trim() || !form.venue.trim() ? 'Code, name and venue are required.'
      : !form.startsAt ? 'Choose a date and time.'
      : form.price.trim() === '' || !(price >= 0) ? 'Enter a ticket price of 0 or more.'
      : !editing && !(Number.isInteger(seats) && seats >= 1) ? 'Seats must be a whole number of at least 1.'
      : form.description.length > 2000 ? 'The description can be at most 2000 characters.'
      : form.imageUrl.trim() && !isHttpUrl(form.imageUrl.trim()) ? 'The image must be a link starting with http:// or https://'
      : null;
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    setError(null);
    const details = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      startsAt: fromLocalInputValue(form.startsAt),
      price,
      description: form.description.trim(), // optional: '' clears it when editing
      imageUrl: form.imageUrl.trim(),
    };
    try {
      if (event) await eventsApi.update(event.id, details); // seats are changed only via "Add seats"
      else await eventsApi.create({ ...details, seatsAvailable: seats });
      toast.success(editing ? 'Event updated' : 'Event created');
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err)); // includes "Event code already exists"
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Event code" hint="Unique, 3-20 letters, digits or dashes." value={form.code} onChange={bind('code')} />
        <Field label="Name" value={form.name} onChange={bind('name')} />
        <Field label="Venue" value={form.venue} onChange={bind('venue')} />
        <SelectField label="Category" value={form.category} onChange={bind('category')}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectField>
        <Field label="Date and time" type="datetime-local" value={form.startsAt} onChange={bind('startsAt')} />
        <Field label="Ticket price (₹)" type="number" min={0} step="0.01" value={form.price} onChange={bind('price')} />
        <TextareaField
          label="Description (optional)"
          hint="Shown when someone clicks “View details”."
          rows={4}
          maxLength={2000}
          value={form.description}
          onChange={bind('description')}
        />
        <Field
          label="Image link (optional)"
          type="url"
          placeholder="https://…"
          hint="Leave empty to use a coloured poster for the category."
          value={form.imageUrl}
          onChange={bind('imageUrl')}
        />
        {editing ? (
          <p className="text-xs text-slate-500">Seats are managed with “Add seats” and bookings, not here.</p>
        ) : (
          <Field label="Seats" type="number" min={1} step={1} value={form.seats} onChange={bind('seats')} />
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
