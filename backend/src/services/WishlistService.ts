import { Clock } from '../clock/Clock';
import { hasStarted } from '../clock/hasStarted';
import { NotFoundError } from '../errors/AppError';
import { EventDocument } from '../models/Event';
import { EventRepository } from '../repositories/EventRepository';
import { WishlistRepository } from '../repositories/WishlistRepository';

export interface SavedView {
  event: EventDocument;
  savedAt: Date;
  /** Saved while sold out and seats are available again (an in-app "back in stock" flag). */
  nowAvailable: boolean;
}

export class WishlistService {
  constructor(
    private readonly wishlist: WishlistRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async add(userId: string, eventId: string): Promise<void> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    await this.wishlist.add(userId, eventId, event.seatsAvailable === 0);
  }

  async remove(userId: string, eventId: string): Promise<void> {
    await this.wishlist.remove(userId, eventId); // removing something not saved is not an error
  }

  async list(userId: string): Promise<SavedView[]> {
    const now = this.clock.now();
    const items = await this.wishlist.listByUser(userId);
    const events = await this.events.findByIds([...new Set(items.map((i) => i.event.toString()))]);
    const byId = new Map(events.map((e) => [e.id, e]));

    return items.flatMap((item) => {
      const event = byId.get(item.event.toString());
      if (!event) return []; // the event was deleted
      return [
        {
          event,
          savedAt: item.createdAt ?? new Date(0),
          nowAvailable: item.wasSoldOut && event.seatsAvailable > 0 && !hasStarted(event.startsAt, now),
        },
      ];
    });
  }
}
