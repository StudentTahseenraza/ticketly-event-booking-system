import type {
  AdminBookingRow,
  AdminStats,
  AuthResponse,
  Booking,
  EventInput,
  EventItem,
  EventPage,
  SavedItem,
  SearchFilters,
} from '../types';
import { request } from './client';

export const authApi = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('POST', '/api/auth/register', { body: { name, email, password } }),
  login: (email: string, password: string) =>
    request<AuthResponse>('POST', '/api/auth/login', { body: { email, password } }),
};

export interface SearchOptions {
  sortBy?: 'date' | 'price' | 'seats';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const eventsApi = {
  /** No filters = every upcoming event. Returns one page plus the total number of matches. */
  search: (filters: Partial<SearchFilters> = {}, options: SearchOptions = {}) =>
    request<EventPage>('GET', '/api/events/search', { query: { ...filters, ...options } }),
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

export const wishlistApi = {
  list: async () => (await request<{ items: SavedItem[] }>('GET', '/api/wishlist')).items,
  add: (eventId: string) => request<void>('PUT', `/api/wishlist/${eventId}`),
  remove: (eventId: string) => request<void>('DELETE', `/api/wishlist/${eventId}`),
};

export const adminApi = {
  stats: () => request<AdminStats>('GET', '/api/admin/stats'),
  eventBookings: async (eventId: string) =>
    (await request<{ bookings: AdminBookingRow[] }>('GET', `/api/admin/events/${eventId}/bookings`)).bookings,
};
