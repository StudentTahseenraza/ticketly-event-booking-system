import { formatDateTime, formatPrice } from '../lib/format';
import type { Booking } from '../types';
import { btnDanger, btnSecondary, cardClass } from './ui';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  );
}

interface BookingCardProps {
  booking: Booking;
  onCancel: (booking: Booking) => void;
  /** When given, confirmed bookings get a "View ticket" button. */
  onViewTicket?: (booking: Booking) => void;
}

export function BookingCard({ booking, onCancel, onViewTicket }: BookingCardProps) {
  const { event } = booking;
  const cancelled = booking.status === 'CANCELLED';

  return (
    <article className={`${cardClass} p-5 ${cancelled ? 'opacity-75' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{event?.name ?? 'Event no longer available'}</h3>
          {event && (
            <p className="text-sm text-slate-500">
              {event.venue} · <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
            </p>
          )}
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            cancelled ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {cancelled ? 'Cancelled' : 'Confirmed'}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <Stat label="Tickets" value={booking.tickets} />
        <Stat label="Price each" value={formatPrice(booking.unitPrice)} />
        <Stat label="Total" value={formatPrice(booking.totalPrice)} />
        <Stat label="Booked on" value={formatDateTime(booking.bookedAt)} />
      </dl>
      <p className="mt-3 text-xs text-slate-500">
        Reference <span className="font-mono font-semibold text-slate-700">{booking.reference}</span>
      </p>

      {(booking.canCancel || (onViewTicket && !cancelled)) && (
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          {onViewTicket && !cancelled && (
            <button type="button" className={btnSecondary} onClick={() => onViewTicket(booking)}>
              View ticket
            </button>
          )}
          {booking.canCancel && (
            <button type="button" className={btnDanger} onClick={() => onCancel(booking)}>
              Cancel booking
            </button>
          )}
        </div>
      )}
      {!booking.canCancel && !cancelled && (
        <p className="mt-4 text-xs text-slate-500">Cancellation closed: the event has already started.</p>
      )}
      {booking.cancelledAt && (
        <p className="mt-4 text-xs text-slate-500">Cancelled on {formatDateTime(booking.cancelledAt)}</p>
      )}
    </article>
  );
}
