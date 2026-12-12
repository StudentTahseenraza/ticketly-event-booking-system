import { Clock } from '../clock/Clock';
import { hasStarted } from '../clock/hasStarted';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError';
import { Category, EventDocument } from '../models/Event';
import { EventRepository } from '../repositories/EventRepository';
import { isDuplicateKeyError } from '../utils/mongoErrors';

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  price: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<Omit<CreateEventInput, 'seatsAvailable'>>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'date' | 'price' | 'seats';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface EventPageResult {
  items: EventDocument[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const DEFAULT_PAGE_SIZE = 12;

/** The only thing EventService needs to know about bookings (keeps it independent of that model). */
export interface BookingLookup {
  hasConfirmedBookings(eventId: string): Promise<boolean>;
}

/** Turns a Mongo duplicate-key failure on the event code into a clear 409. */
function translateWriteError(err: unknown): unknown {
  return isDuplicateKeyError(err) ? new ConflictError('Event code already exists') : err;
}

/** "2027-02-10" as an end date means the END of that day (UTC), not midnight. */
const endOfRange = (value: string): Date =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T23:59:59.999Z`) : new Date(value);

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
    private readonly bookings: BookingLookup,
  ) {}

  async create(input: CreateEventInput): Promise<EventDocument> {
    this.assertInFuture(input.startsAt);
    try {
      return await this.events.create(input);
    } catch (err) {
      throw translateWriteError(err);
    }
  }

  listUpcoming(): Promise<EventDocument[]> {
    return this.events.search({ after: this.clock.now() });
  }

  async search(filters: EventSearchFilters): Promise<EventPageResult> {
    const from = filters.startDate ? new Date(filters.startDate) : undefined;
    const to = filters.endDate ? endOfRange(filters.endDate) : undefined;
    if (from && to && from > to) throw new ValidationError('startDate must not be after endDate');

    const page = filters.page ?? 1;
    const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
    const { items, total } = await this.events.searchPage(
      {
        after: this.clock.now(),
        name: filters.name,
        venue: filters.venue,
        category: filters.category,
        from,
        to,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
      },
      { sortBy: filters.sortBy ?? 'date', order: filters.order ?? 'asc', page, limit },
    );
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async update(id: string, patch: UpdateEventInput): Promise<EventDocument> {
    if (patch.startsAt) this.assertInFuture(patch.startsAt);
    let updated: EventDocument | null;
    try {
      updated = await this.events.update(id, patch);
    } catch (err) {
      throw translateWriteError(err);
    }
    if (!updated) throw new NotFoundError('Event not found');
    return updated;
  }

  async delete(id: string): Promise<void> {
    if (await this.bookings.hasConfirmedBookings(id)) {
      throw new ConflictError(
        'This event has confirmed bookings and cannot be deleted',
        'EVENT_HAS_BOOKINGS',
      );
    }
    const deleted = await this.events.delete(id);
    if (!deleted) throw new NotFoundError('Event not found');
  }

  async addSeats(id: string, seats: number): Promise<EventDocument> {
    const updated = await this.events.addSeats(id, seats);
    if (!updated) throw new NotFoundError('Event not found');
    return updated;
  }

  private assertInFuture(startsAt: Date): void {
    if (hasStarted(startsAt, this.clock.now())) {
      throw new ValidationError('Event date and time must be in the future');
    }
  }
}
