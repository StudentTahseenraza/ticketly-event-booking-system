import { Category, EventDocument } from '../models/Event';

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string;
  imageUrl: string;
}

/** The only shape in which an event leaves the API. */
export const toEventDto = (e: EventDocument): EventDto => ({
  id: e.id,
  code: e.code,
  name: e.name,
  venue: e.venue,
  category: e.category,
  startsAt: e.startsAt.toISOString(),
  price: e.price,
  seatsAvailable: e.seatsAvailable,
  description: e.description ?? '',
  imageUrl: e.imageUrl ?? '',
});
