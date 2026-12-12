import { hasStarted } from '../clock/hasStarted';
import { BookingDocument } from '../models/Booking';
import { EventDocument } from '../models/Event';

/** A booking together with its event and whether it can still be cancelled right now. */
export interface BookingView {
  booking: BookingDocument;
  event: EventDocument | null; // null only if the event was deleted after the booking was cancelled
  canCancel: boolean;
}

export function makeBookingView(
  booking: BookingDocument,
  event: EventDocument | null,
  now: Date,
): BookingView {
  const canCancel =
    booking.status === 'CONFIRMED' && event !== null && !hasStarted(event.startsAt, now);
  return { booking, event, canCancel };
}
