import { Event, IEvent } from '../../src/models/Event';

/** Fixed "current time" used by event tests. Events below are all after this. */
export const NOW = new Date('2026-12-10T10:00:00.000Z');

export const validEvent = (over: Record<string, unknown> = {}) => ({
  code: 'CONC-001',
  name: 'Rock Night',
  venue: 'Hitex Arena',
  category: 'concert',
  startsAt: '2027-01-15T18:00:00.000Z',
  price: 1500,
  seatsAvailable: 100,
  ...over,
});

let seq = 0;
/** Inserts an event straight into the DB (bypasses API rules, so past events are possible). */
export async function seedEvent(over: Record<string, unknown> = {}) {
  return Event.create(validEvent({ code: `SEED-${++seq}`, ...over }) as unknown as IEvent);
}
