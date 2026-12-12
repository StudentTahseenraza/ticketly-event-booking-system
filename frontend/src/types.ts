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
  description: string; // optional on the server; '' when not set
  imageUrl: string; // optional on the server; '' when not set
}
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description?: string;
  imageUrl?: string;
}

export interface Booking {
  id: string;
  reference: string;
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

export interface EventPage {
  events: EventItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SavedItem {
  event: EventItem;
  savedAt: string;
  /** Saved while sold out and seats are available again. */
  nowAvailable: boolean;
}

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
