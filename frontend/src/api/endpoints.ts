import type { AuthResponse, Booking, EventInput, EventItem, SearchFilters } from '../types';
import { request } from './client';

export const authApi = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('POST', '/api/auth/register', { body: { name, email, password } }),
  login: (email: string, password: string) =>
    request<AuthResponse>('POST', '/api/auth/login', { body: { email, password } }),
};

export const eventsApi = {
  /** No filters = every upcoming event. */
  search: async (filters: Partial<SearchFilters> = {}) =>
    (await request<{ events: EventItem[] }>('GET', '/api/events/search', { query: filters })).events,
  create: async (input: EventInput) =>
    (await request<{ event: EventItem }>('POST', '/api/events', { body: input })).event,
  update: async (id: string, patch: Partial<Omit<EventInput, 'seatsAvailable'>>) =>
    (await request<{ event: EventItem }>('PUT', `/api/events/${id}`, { body: patch })).event,
  remove: (id: string) => request<void>('DELETE', `/api/events/${id}`),
  addSeats: async (id: string, seats: number) =>
    (await request<{ event: EventItem }>('POST', `/api/events/${id}/add-seats`, { body: { seats } })).event,
};

export const bookingsApi = {
  book: async (eventId: string, tickets: number) =>
    (await request<{ booking: Booking }>('POST', `/api/events/${eventId}/book`, { body: { tickets } })).booking,
  mine: async () => (await request<{ bookings: Booking[] }>('GET', '/api/bookings/me')).bookings,
  cancel: async (id: string) => (await request<{ booking: Booking }>('POST', `/api/bookings/${id}/cancel`)).booking,
};
