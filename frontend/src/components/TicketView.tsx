import { formatDateTime, formatPrice } from '../lib/format';
import type { Booking } from '../types';
import { QrCode } from './QrCode';

/**
 * The e-ticket. Colours are inline so it stays a light "paper" ticket in dark mode and prints correctly.
 */
export function TicketView({ booking }: { booking: Booking }) {
  const { event } = booking;
  const cancelled = booking.status === 'CANCELLED';
  const muted = { color: '#666' };

  return (
    <div
      className="print-area overflow-hidden rounded-2xl shadow-lg"
      style={{ background: '#fff', color: '#111', border: '1px solid #ddd' }}
    >
      <div style={{ background: '#4f46e5', color: '#fff' }} className="flex items-center justify-between px-5 py-3">
        <span className="font-bold">🎟 Ticketly e-ticket</span>
        <span className="text-xs font-semibold uppercase tracking-wide">{cancelled ? 'Cancelled' : 'Confirmed'}</span>
      </div>

      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3">
          <div>
            <p className="text-xl font-bold">{event?.name ?? 'Event no longer available'}</p>
            {event && (
              <p className="text-sm" style={muted}>
                {event.venue} · {formatDateTime(event.startsAt)}
              </p>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <div>
              <dt style={muted}>Tickets</dt>
              <dd className="font-semibold">{booking.tickets}</dd>
            </div>
            <div>
              <dt style={muted}>Total paid</dt>
              <dd className="font-semibold">{formatPrice(booking.totalPrice)}</dd>
            </div>
            <div className="col-span-2">
              <dt style={muted}>Booking reference</dt>
              <dd className="font-mono text-lg font-bold tracking-wider">{booking.reference}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col items-center gap-1" style={{ opacity: cancelled ? 0.3 : 1 }}>
          <QrCode value={`TICKETLY:${booking.reference}`} />
          <p className="text-xs" style={muted}>
            Show this at the entrance
          </p>
        </div>
      </div>
    </div>
  );
}
