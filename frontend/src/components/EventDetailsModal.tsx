import type { ReactNode } from 'react';
import { formatCountdown } from '../lib/countdown';
import { formatDateTime, formatPrice } from '../lib/format';
import { getEventStatus } from '../lib/eventStatus';
import type { EventItem } from '../types';
import { EventPoster } from './EventPoster';
import { Modal } from './Modal';
import { btnPrimary, btnSecondary } from './ui';

interface EventDetailsModalProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
  onClose: () => void;
  saved?: boolean;
  onToggleSave?: (event: EventItem) => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}

/** Full information about one event, including the optional description. */
export function EventDetailsModal({ event, now, onBook, onClose, saved, onToggleSave }: EventDetailsModalProps) {
  const status = getEventStatus(event, now);
  const description = event.description.trim();

  return (
    <Modal title={event.name} onClose={onClose} size="lg">
      <EventPoster event={event} className="mb-4 h-48 w-full rounded-xl" />

      <h3 className="text-sm font-semibold text-slate-900">About this event</h3>
      {description ? (
        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">{description}</p>
      ) : (
        <p className="mt-1 text-sm italic text-slate-500">The organiser has not added a description yet.</p>
      )}

      <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
        <Row label="Venue">{event.venue}</Row>
        <Row label="Date and time">{formatDateTime(event.startsAt)}</Row>
        <Row label="Category">
          <span className="capitalize">{event.category}</span>
        </Row>
        <Row label="Price per ticket">{formatPrice(event.price)}</Row>
        <Row label="Seats left">{status === 'STARTED' ? '-' : event.seatsAvailable}</Row>
        <Row label="Event code">{event.code}</Row>
      </dl>

      {status !== 'STARTED' && <p className="mt-3 text-sm font-medium text-indigo-600">{formatCountdown(event.startsAt, now)}</p>}

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        {onToggleSave && saved !== undefined && (
          <button type="button" className={btnSecondary} aria-pressed={saved} onClick={() => onToggleSave?.(event)}>
            {saved ? '♥ Saved' : status === 'SOLD_OUT' ? '♡ Notify me' : '♡ Save'}
          </button>
        )}
        <button type="button" className={btnSecondary} onClick={onClose}>
          Close
        </button>
        <button type="button" className={btnPrimary} disabled={status !== 'AVAILABLE'} onClick={() => onBook(event)}>
          {status === 'AVAILABLE' ? 'Book tickets' : status === 'SOLD_OUT' ? 'Sold out' : 'Event started'}
        </button>
      </div>
    </Modal>
  );
}
