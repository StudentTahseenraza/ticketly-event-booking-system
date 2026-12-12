import type { Booking, EventItem, User } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
export const inDays = (days: number): string => new Date(Date.now() + days * DAY_MS).toISOString();

export const USER: User = { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role: 'USER' };
export const ADMIN: User = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' };

export const makeEvent = (over: Partial<EventItem> = {}): EventItem => ({
  id: 'e1',
  code: 'ROCK-01',
  name: 'Rock Night',
  venue: 'Hitex Arena',
  category: 'concert',
  startsAt: inDays(7),
  price: 1500,
  seatsAvailable: 100,
  description: '',
  imageUrl: '',
  ...over,
});

export const makeBooking = (over: Partial<Booking> = {}): Booking => ({
  id: 'b1',
  reference: 'TKT-ABC12345',
  eventId: 'e1',
  event: makeEvent(),
  tickets: 2,
  unitPrice: 1500,
  totalPrice: 3000,
  bookedAt: new Date().toISOString(),
  status: 'CONFIRMED',
  cancelledAt: null,
  canCancel: true,
  ...over,
});
