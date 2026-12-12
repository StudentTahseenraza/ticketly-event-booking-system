import { createApp } from '../../src/app';
import { Booking } from '../../src/models/Booking';
import { Event } from '../../src/models/Event';
import { userToken } from '../helpers/auth';
import { bookReq } from '../helpers/bookings';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp({ clock: new TestClock(NOW) });

beforeAll(connectTestDb);
afterEach(clearDb);
afterAll(closeTestDb);

const buyers = (n: number) =>
  Promise.all(Array.from({ length: n }, (_, i) => userToken(app, `buyer${i}@example.com`)));

describe('concurrent booking', () => {
  it('never oversells: 20 parallel single-ticket requests for 5 seats', async () => {
    const eventId = (await seedEvent({ seatsAvailable: 5 })).id;
    const tokens = await buyers(20);

    const results = await Promise.all(tokens.map((t) => bookReq(app, t, eventId, { tickets: 1 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(15);
    expect((await Event.findById(eventId))?.seatsAvailable).toBe(0);
    expect(await Booking.countDocuments({ event: eventId, status: 'CONFIRMED' })).toBe(5);
  });

  it('handles mixed sizes: 3 parallel requests for 3 tickets with 7 seats', async () => {
    const eventId = (await seedEvent({ seatsAvailable: 7 })).id;
    const tokens = await buyers(3);

    const results = await Promise.all(tokens.map((t) => bookReq(app, t, eventId, { tickets: 3 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect((await Event.findById(eventId))?.seatsAvailable).toBe(1);
  });

  it('keeps seats and confirmed tickets in balance', async () => {
    const eventId = (await seedEvent({ seatsAvailable: 30 })).id;
    const tokens = await buyers(12);

    await Promise.all(tokens.map((t, i) => bookReq(app, t, eventId, { tickets: (i % 4) + 1 })));

    const seats = (await Event.findById(eventId))!.seatsAvailable;
    const sold = await Booking.aggregate([
      { $match: { status: 'CONFIRMED' } },
      { $group: { _id: null, total: { $sum: '$tickets' } } },
    ]);
    expect(seats + (sold[0]?.total ?? 0)).toBe(30);
    expect(seats).toBeGreaterThanOrEqual(0);
  });
});
