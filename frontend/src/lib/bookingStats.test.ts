import { describe, expect, it } from 'vitest';
import { makeBooking, makeEvent } from '../test/factories';
import { bookingGroup, computeBookingStats } from './bookingStats';

const NOW = new Date('2026-12-10T10:00:00.000Z');
const future = makeEvent({ startsAt: '2027-01-01T10:00:00.000Z' });
const past = makeEvent({ id: 'e2', startsAt: '2026-12-01T10:00:00.000Z' });

describe('bookingGroup', () => {
  it('puts a confirmed booking for a future event in upcoming', () => {
    expect(bookingGroup(makeBooking({ event: future }), NOW)).toBe('upcoming');
  });
  it('puts a confirmed booking for a started event in past', () => {
    expect(bookingGroup(makeBooking({ event: past }), NOW)).toBe('past');
  });
  it('puts cancelled bookings in cancelled whatever the date', () => {
    expect(bookingGroup(makeBooking({ event: future, status: 'CANCELLED' }), NOW)).toBe('cancelled');
  });
  it('treats a booking without an event as past', () => {
    expect(bookingGroup(makeBooking({ event: null }), NOW)).toBe('past');
  });
});

describe('computeBookingStats', () => {
  it('adds up spend and tickets for non-cancelled bookings only', () => {
    const stats = computeBookingStats(
      [
        makeBooking({ id: 'a', event: future, tickets: 2, totalPrice: 300.5 }),
        makeBooking({ id: 'b', event: past, tickets: 1, totalPrice: 100.25 }),
        makeBooking({ id: 'c', event: future, tickets: 5, totalPrice: 999, status: 'CANCELLED' }),
      ],
      NOW,
    );
    expect(stats).toEqual({ totalSpent: 400.75, ticketsBought: 3, upcoming: 1, past: 1, cancelled: 1 });
  });

  it('is all zeros for no bookings', () => {
    expect(computeBookingStats([], NOW)).toEqual({ totalSpent: 0, ticketsBought: 0, upcoming: 0, past: 0, cancelled: 0 });
  });
});
