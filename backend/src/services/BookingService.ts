import { Clock } from '../clock/Clock';
import { hasStarted } from '../clock/hasStarted';
import { AppError, ForbiddenError, NotFoundError } from '../errors/AppError';
import {
  AlreadyCancelledError,
  EventStartedError,
  InsufficientSeatsError,
  SoldOutError,
} from '../errors/bookingErrors';
import { BookingRepository } from '../repositories/BookingRepository';
import { EventRepository } from '../repositories/EventRepository';
import { roundMoney } from '../utils/money';
import { BookingView, makeBookingView } from './bookingView';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<BookingView> {
    const now = this.clock.now();

    // Step 1: atomically reserve the seats. A refusal leaves seats untouched.
    const event = await this.events.reserveSeats(eventId, tickets, now);
    if (!event) throw await this.explainRefusal(eventId, now);

    // Step 2: record the booking. If that fails, give the seats back.
    try {
      const booking = await this.bookings.create({
        userId,
        eventId,
        tickets,
        unitPrice: event.price,
        totalPrice: roundMoney(event.price * tickets),
        bookedAt: now,
      });
      return makeBookingView(booking, event, now);
    } catch (err) {
      await this.events.addSeats(eventId, tickets);
      throw err;
    }
  }

  async listForUser(userId: string): Promise<BookingView[]> {
    const now = this.clock.now();
    const bookings = await this.bookings.findByUser(userId);
    const eventIds = [...new Set(bookings.map((b) => b.event.toString()))];
    const events = await this.events.findByIds(eventIds); // one query, not one per booking
    const byId = new Map(events.map((e) => [e.id, e]));
    return bookings.map((b) => makeBookingView(b, byId.get(b.event.toString()) ?? null, now));
  }

  async cancel(userId: string, bookingId: string): Promise<BookingView> {
    const now = this.clock.now();

    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.user.toString() !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }
    if (booking.status === 'CANCELLED') throw new AlreadyCancelledError();

    const event = await this.events.findById(booking.event.toString());
    if (!event) throw new NotFoundError('Event not found'); // unreachable: events with confirmed bookings cannot be deleted
    if (hasStarted(event.startsAt, now)) {
      throw new EventStartedError('Cannot cancel: the event has already started');
    }

    // Atomic flip: of two simultaneous cancels only one gets a document back.
    const cancelled = await this.bookings.markCancelled(bookingId, userId, now);
    if (!cancelled) throw new AlreadyCancelledError();

    const updatedEvent = await this.events.addSeats(event.id, cancelled.tickets);
    return makeBookingView(cancelled, updatedEvent ?? event, now);
  }

  /** The reservation was refused; work out why so the client gets a precise error. */
  private async explainRefusal(eventId: string, now: Date): Promise<AppError> {
    const event = await this.events.findById(eventId);
    if (!event) return new NotFoundError('Event not found');
    if (hasStarted(event.startsAt, now)) return new EventStartedError();
    if (event.seatsAvailable === 0) return new SoldOutError();
    return new InsufficientSeatsError(event.seatsAvailable);
  }
}
