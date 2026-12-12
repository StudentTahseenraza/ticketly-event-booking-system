import { Clock } from '../clock/Clock';
import { NotFoundError } from '../errors/AppError';
import { BookingRepository } from '../repositories/BookingRepository';
import { EventRepository } from '../repositories/EventRepository';
import { UserRepository } from '../repositories/UserRepository';
import { roundMoney } from '../utils/money';
import { bookingReference } from '../utils/reference';

export interface AdminStats {
  revenue: number;
  ticketsSold: number;
  confirmedBookings: number;
  cancelledBookings: number;
  upcomingEvents: number;
  topEvents: { eventId: string; code: string; name: string; tickets: number; revenue: number }[];
}

export interface AdminBookingRow {
  id: string;
  reference: string;
  user: { id: string; name: string; email: string } | null;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  cancelledAt: string | null;
}

/** Read-only reporting for administrators. */
export class AdminService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly users: UserRepository,
    private readonly clock: Clock,
  ) {}

  async stats(): Promise<AdminStats> {
    const [summary, cancelled, upcoming, top] = await Promise.all([
      this.bookings.confirmedSummary(),
      this.bookings.countCancelled(),
      this.events.countUpcoming(this.clock.now()),
      this.bookings.topEvents(5),
    ]);
    return {
      revenue: roundMoney(summary.revenue),
      ticketsSold: summary.tickets,
      confirmedBookings: summary.bookings,
      cancelledBookings: cancelled,
      upcomingEvents: upcoming,
      topEvents: top.map((t) => ({
        eventId: t._id.toString(),
        code: t.event.code,
        name: t.event.name,
        tickets: t.tickets,
        revenue: roundMoney(t.revenue),
      })),
    };
  }

  async bookingsForEvent(eventId: string): Promise<AdminBookingRow[]> {
    if (!(await this.events.findById(eventId))) throw new NotFoundError('Event not found');

    const bookings = await this.bookings.findByEvent(eventId);
    const users = await this.users.findByIds([...new Set(bookings.map((b) => b.user.toString()))]);
    const byId = new Map(users.map((u) => [u.id, u]));

    return bookings.map((b) => {
      const u = byId.get(b.user.toString());
      return {
        id: b.id,
        reference: bookingReference(b.id),
        user: u ? { id: u.id, name: u.name, email: u.email } : null,
        tickets: b.tickets,
        unitPrice: b.unitPrice,
        totalPrice: b.totalPrice,
        status: b.status,
        bookedAt: b.bookedAt.toISOString(),
        cancelledAt: b.cancelledAt ? b.cancelledAt.toISOString() : null,
      };
    });
  }
}
