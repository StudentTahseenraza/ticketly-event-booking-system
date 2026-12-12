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

  search(c: EventSearchCriteria): Promise<EventDocument[]> {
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
    return Event.find(filter).sort({ startsAt: 1 });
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
