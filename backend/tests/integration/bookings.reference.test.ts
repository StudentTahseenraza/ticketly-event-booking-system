import { createApp } from '../../src/app';
import { userToken } from '../helpers/auth';
import { bookReq, myBookingsReq } from '../helpers/bookings';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp({ clock: new TestClock(NOW) });

beforeAll(connectTestDb);
afterEach(clearDb);
afterAll(closeTestDb);

describe('booking reference', () => {
  it('is returned on booking and stays the same in My Bookings', async () => {
    const user = await userToken(app);
    const eventId = (await seedEvent()).id;

    const booked = await bookReq(app, user, eventId, { tickets: 1 });
    const mine = await myBookingsReq(app, user);

    expect(booked.body.booking.reference).toMatch(/^TKT-[0-9A-F]{8}$/);
    expect(mine.body.bookings[0].reference).toBe(booked.body.booking.reference);
  });

  it('differs between bookings', async () => {
    const user = await userToken(app);
    const eventId = (await seedEvent()).id;

    const a = await bookReq(app, user, eventId, { tickets: 1 });
    const b = await bookReq(app, user, eventId, { tickets: 1 });

    expect(a.body.booking.reference).not.toBe(b.body.booking.reference);
  });
});
