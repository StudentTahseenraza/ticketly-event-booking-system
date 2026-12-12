import { BookingStatus } from '../models/Booking';
import { BookingView } from '../services/bookingView';
import { bookingReference } from '../utils/reference';
import { EventDto, toEventDto } from './eventDto';

export interface BookingDto {
  id: string;
  reference: string;
  eventId: string;
  event: EventDto | null;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  canCancel: boolean;
}

export const toBookingDto = ({ booking, event, canCancel }: BookingView): BookingDto => ({
  id: booking.id,
  reference: bookingReference(booking.id),
  eventId: booking.event.toString(),
  event: event ? toEventDto(event) : null,
  tickets: booking.tickets,
  unitPrice: booking.unitPrice,
  totalPrice: booking.totalPrice,
  bookedAt: booking.bookedAt.toISOString(),
  status: booking.status,
  cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
  canCancel,
});
