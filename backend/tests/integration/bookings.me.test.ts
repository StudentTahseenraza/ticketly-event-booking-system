import request from 'supertest';
import { createApp } from '../../src/app';
import { userToken } from '../helpers/auth';
import { bookReq, cancelReq, myBookingsReq } from '../helpers/bookings';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const clock = new TestClock(NOW);
const app = createApp({ clock });
let user: string;
let other: string;
let eventA: string;
let eventB: string;

const T1 = new Date('2026-12-10T11:00:00.000Z');
const T2 = new Date('2026-12-10T12:00:00.000Z');

beforeAll(connectTestDb);
beforeEach(async () => {
  clock.set(NOW);
  user = await userToken(app, 'user@example.com');
  other = await userToken(app, 'other@example.com');
  eventA = (await seedEvent({ name: 'Event A', startsAt: new Date('2027-01-15T18:00:00Z') })).id;
  eventB = (await seedEvent({ name: 'Event B', startsAt: new Date('2027-02-15T18:00:00Z') })).id;
});
afterEach(clearDb);
afterAll(closeTestDb);

describe('GET /api/bookings/me', () => {
  it("returns only the caller's bookings, newest first", async () => {
    clock.set(T1);
    const first = await bookReq(app, user, eventA, { tickets: 1 });
    clock.set(T2);
    const second = await bookReq(app, user, eventB, { tickets: 2 });
    await bookReq(app, other, eventA, { tickets: 1 });

    const res = await myBookingsReq(app, user);

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b: { id: string }) => b.id)).toEqual([
      second.body.booking.id,
      first.body.booking.id,
    ]);
  });

  it('includes event details, totals and the canCancel flag', async () => {
    await bookReq(app, user, eventA, { tickets: 2 });
    const res = await myBookingsReq(app, user);

    expect(res.body.bookings[0]).toMatchObject({
      tickets: 2,
      totalPrice: 3000,
      status: 'CONFIRMED',
      canCancel: true,
      event: { id: eventA, name: 'Event A', venue: 'Hitex Arena' },
    });
  });

  it('shows cancelled bookings with canCancel false', async () => {
    const booked = await bookReq(app, user, eventA, { tickets: 1 });
    await cancelReq(app, user, booked.body.booking.id);

    const res = await myBookingsReq(app, user);
    expect(res.body.bookings[0]).toMatchObject({ status: 'CANCELLED', canCancel: false });
    expect(res.body.bookings[0].cancelledAt).toEqual(expect.any(String));
  });

  it('flips canCancel to false once the event has started', async () => {
    await bookReq(app, user, eventA, { tickets: 1 });
    clock.set(new Date('2027-01-15T18:00:00.000Z'));

    const res = await myBookingsReq(app, user);
    expect(res.body.bookings[0]).toMatchObject({ status: 'CONFIRMED', canCancel: false });
  });

  it('returns an empty list for a user with no bookings', async () => {
    const res = await myBookingsReq(app, user);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ bookings: [] });
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/bookings/me');
    expect(res.status).toBe(401);
  });
});
