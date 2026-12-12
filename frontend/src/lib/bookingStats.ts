import type { Booking } from '../types';

export type BookingGroup = 'upcoming' | 'past' | 'cancelled';

/** Which tab a booking belongs to. */
export function bookingGroup(booking: Booking, now: Date): BookingGroup {
  if (booking.status === 'CANCELLED') return 'cancelled';
  const startsAt = booking.event ? new Date(booking.event.startsAt).getTime() : 0;
  return startsAt > now.getTime() ? 'upcoming' : 'past';
}

export interface BookingStats {
  totalSpent: number;
  ticketsBought: number;
  upcoming: number;
  past: number;
  cancelled: number;
}

/** Cancelled bookings are not counted as money spent or tickets bought. */
export function computeBookingStats(bookings: Booking[], now: Date): BookingStats {
  const stats: BookingStats = { totalSpent: 0, ticketsBought: 0, upcoming: 0, past: 0, cancelled: 0 };
  for (const b of bookings) {
    const group = bookingGroup(b, now);
    stats[group] += 1;
    if (group !== 'cancelled') {
      stats.totalSpent += b.totalPrice;
      stats.ticketsBought += b.tickets;
    }
  }
  stats.totalSpent = Math.round(stats.totalSpent * 100) / 100;
  return stats;
}
