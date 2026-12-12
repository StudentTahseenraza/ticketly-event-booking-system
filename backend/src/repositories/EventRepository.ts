import { Event, EventDocument, IEvent } from '../models/Event';
import { escapeRegex } from '../utils/escapeRegex';

export interface EventSearchCriteria {
  after: Date; // only events starting after this instant
  name?: string;
  venue?: string;
  category?: string;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export type SortField = 'date' | 'price' | 'seats';
export interface PageRequest {
  sortBy: SortField;
  order: 'asc' | 'desc';
  page: number;
  limit: number;
}

export class EventRepository {
  create(data: IEvent): Promise<EventDocument> {
    return Event.create(data);
  }

  findById(id: string): Promise<EventDocument | null> {
    return Event.findById(id);
  }

  findByIds(ids: string[]): Promise<EventDocument[]> {
    return Event.find({ _id: { $in: ids } });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private buildFilter(c: EventSearchCriteria): Record<string, any> {
    const startsAt: Record<string, Date> = { $gt: c.after };
    if (c.from) startsAt.$gte = c.from;
    if (c.to) startsAt.$lte = c.to;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = { startsAt };
    if (c.name) filter.name = { $regex: escapeRegex(c.name), $options: 'i' };
    if (c.venue) filter.venue = { $regex: escapeRegex(c.venue), $options: 'i' };
    if (c.category) filter.category = c.category;
    if (c.minPrice !== undefined || c.maxPrice !== undefined) {
      filter.price = {
        ...(c.minPrice !== undefined ? { $gte: c.minPrice } : {}),
        ...(c.maxPrice !== undefined ? { $lte: c.maxPrice } : {}),
      };
    }
    return filter;
  }

  /** All matching events, soonest first (used by the plain "upcoming" list). */
  search(c: EventSearchCriteria): Promise<EventDocument[]> {
    return Event.find(this.buildFilter(c)).sort({ startsAt: 1 });
  }

  /** One sorted page of matching events plus the total number of matches. */
  async searchPage(c: EventSearchCriteria, p: PageRequest): Promise<{ items: EventDocument[]; total: number }> {
    const filter = this.buildFilter(c);
    const field = p.sortBy === 'price' ? 'price' : p.sortBy === 'seats' ? 'seatsAvailable' : 'startsAt';
    const sort: Record<string, 1 | -1> = { [field]: p.order === 'desc' ? -1 : 1 };
    if (field !== 'startsAt') sort.startsAt = 1; // stable, predictable tie-breakers
    sort._id = 1;

    const [items, total] = await Promise.all([
      Event.find(filter).sort(sort).skip((p.page - 1) * p.limit).limit(p.limit),
      Event.countDocuments(filter),
    ]);
    return { items, total };
  }

  countUpcoming(now: Date): Promise<number> {
    return Event.countDocuments({ startsAt: { $gt: now } });
  }

  update(id: string, patch: Partial<Omit<IEvent, 'seatsAvailable'>>): Promise<EventDocument | null> {
    return Event.findByIdAndUpdate(id, { $set: patch }, { new: true, runValidators: true });
  }

  delete(id: string): Promise<EventDocument | null> {
    return Event.findByIdAndDelete(id);
  }

  /** Atomic increment: concurrent additions and bookings never overwrite each other. */
  addSeats(id: string, seats: number): Promise<EventDocument | null> {
    return Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, { new: true });
  }

  /**
   * Atomically takes `tickets` seats, but only if the event is still upcoming and has enough seats.
   * One conditional update means parallel requests can never oversell. Returns null if refused.
   */
  reserveSeats(id: string, tickets: number, now: Date): Promise<EventDocument | null> {
    return Event.findOneAndUpdate(
      { _id: id, startsAt: { $gt: now }, seatsAvailable: { $gte: tickets } },
      { $inc: { seatsAvailable: -tickets } },
      { new: true },
    );
  }
}
