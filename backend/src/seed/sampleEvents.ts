import { IEvent } from '../models/Event';

const DAY_MS = 24 * 60 * 60 * 1000;

/** `days` from now, at `hourUtc`:00 UTC. Always at least 2 days out, so never in the past. */
const inDays = (now: Date, days: number, hourUtc: number): Date => {
  const date = new Date(now.getTime() + days * DAY_MS);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
};

/** Demo data. Dates are relative to `now`, so the events are upcoming whenever you seed. */
export const buildSampleEvents = (now: Date): IEvent[] => [
  { code: 'DEMO-ROCK-01', name: 'Rock Night', venue: 'Hitex Arena', category: 'concert', price: 1500, seatsAvailable: 200, startsAt: inDays(now, 10, 13) },
  { code: 'DEMO-JAZZ-01', name: 'Jazz Evening', venue: 'Shilpakala Vedika', category: 'concert', price: 800, seatsAvailable: 150, startsAt: inDays(now, 21, 14) },
  { code: 'DEMO-DERBY-01', name: 'Derby Day', venue: 'Gachibowli Stadium', category: 'sports', price: 300, seatsAvailable: 500, startsAt: inDays(now, 14, 10) },
  { code: 'DEMO-CRIC-01', name: 'Cricket Finals', venue: 'Rajiv Gandhi Stadium', category: 'sports', price: 1200, seatsAvailable: 300, startsAt: inDays(now, 30, 9) },
  { code: 'DEMO-TECH-01', name: 'Tech Summit', venue: 'HICC Novotel', category: 'conference', price: 5000, seatsAvailable: 120, startsAt: inDays(now, 45, 4) },
  { code: 'DEMO-OSS-01', name: 'Open Source Meetup', venue: 'T-Hub', category: 'conference', price: 0, seatsAvailable: 60, startsAt: inDays(now, 7, 12) },
  { code: 'DEMO-HAMLET-01', name: 'Hamlet', venue: 'Ravindra Bharathi', category: 'theatre', price: 500, seatsAvailable: 80, startsAt: inDays(now, 28, 13) },
  // Sold out on purpose: lets the UI demonstrate the disabled "Book" button.
  { code: 'DEMO-COMEDY-01', name: 'Stand-up Comedy Night', venue: 'Phoenix Arena', category: 'other', price: 700, seatsAvailable: 0, startsAt: inDays(now, 12, 14) },
];
