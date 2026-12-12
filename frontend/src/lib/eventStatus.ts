import type { EventItem } from '../types';

export type EventStatus = 'AVAILABLE' | 'SOLD_OUT' | 'STARTED';

/** Mirrors the API rule: an event has started at its start instant. */
export function getEventStatus(event: Pick<EventItem, 'startsAt' | 'seatsAvailable'>, now: Date): EventStatus {
  if (new Date(event.startsAt).getTime() <= now.getTime()) return 'STARTED';
  if (event.seatsAvailable <= 0) return 'SOLD_OUT';
  return 'AVAILABLE';
}
