export type Role = 'USER' | 'ADMIN';
export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}
export interface AuthResponse {
  token: string;
  user: User;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string; // ISO 8601, UTC
  price: number;
  seatsAvailable: number;
}
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export interface Booking {
  id: string;
  eventId: string;
  event: EventItem | null;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  cancelledAt: string | null;
  canCancel: boolean;
}

// A type alias (not an interface) so it can be passed as a query-string record.
export type SearchFilters = {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
};

/** State of a list that is fetched from the API. */
export interface ListState<T> {
  status: 'loading' | 'ready' | 'error';
  items: T[];
  error?: string;
}
