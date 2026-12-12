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
  { code: 'DEMO-ROCK-01', description: "A high-energy night of live rock with three bands and a full light show. Doors open one hour before the first act. Food stalls and merchandise on site.", name: 'Rock Night', venue: 'Hitex Arena', category: 'concert', price: 1500, seatsAvailable: 200, startsAt: inDays(now, 10, 13) },
  { code: 'DEMO-JAZZ-01', description: "An intimate evening of live jazz with a quartet and guest vocalists. Seated venue with an interval. A relaxed night for music lovers.", name: 'Jazz Evening', venue: 'Shilpakala Vedika', category: 'concert', price: 800, seatsAvailable: 150, startsAt: inDays(now, 21, 14) },
  { code: 'DEMO-DERBY-01', description: "The city derby returns. Expect a packed stadium, family-friendly stands and food counters. Gates open two hours before kick-off.", name: 'Derby Day', venue: 'Gachibowli Stadium', category: 'sports', price: 300, seatsAvailable: 500, startsAt: inDays(now, 14, 10) },
  { code: 'DEMO-CRIC-01', description: "The season finale with the two top teams. Full-day match with covered seating and refreshments available throughout.", name: 'Cricket Finals', venue: 'Rajiv Gandhi Stadium', category: 'sports', price: 1200, seatsAvailable: 300, startsAt: inDays(now, 30, 9) },
  { code: 'DEMO-TECH-01', description: "A one-day summit on software, cloud and AI with talks, workshops and a networking lunch. Bring your laptop for the hands-on tracks.", name: 'Tech Summit', venue: 'HICC Novotel', category: 'conference', price: 5000, seatsAvailable: 120, startsAt: inDays(now, 45, 4) },
  { code: 'DEMO-OSS-01', description: "A free community meetup for open source contributors: lightning talks, a pair-programming corner and plenty of networking.", name: 'Open Source Meetup', venue: 'T-Hub', category: 'conference', price: 0, seatsAvailable: 60, startsAt: inDays(now, 7, 12) },
  { code: 'DEMO-HAMLET-01', description: "A fresh staging of Shakespeare's tragedy by a local theatre company. Runs about two and a half hours with one interval.", name: 'Hamlet', venue: 'Ravindra Bharathi', category: 'theatre', price: 500, seatsAvailable: 80, startsAt: inDays(now, 28, 13) },
  // Sold out on purpose: lets the UI demonstrate the disabled "Book" button.
  { code: 'DEMO-COMEDY-01', description: "An evening of stand-up from five comedians. Adult humour, age 16 and above. This show is sold out on purpose, so you can try the Saved list.", name: 'Stand-up Comedy Night', venue: 'Phoenix Arena', category: 'other', price: 700, seatsAvailable: 0, startsAt: inDays(now, 12, 14) },
];
