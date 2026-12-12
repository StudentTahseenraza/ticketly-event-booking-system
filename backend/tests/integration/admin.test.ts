import request from 'supertest';
import { createApp } from '../../src/app';
import { Booking } from '../../src/models/Booking';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { bookReq, cancelReq } from '../helpers/bookings';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const clock = new TestClock(NOW);
const app = createApp({ clock });
let admin: string;
let user1: string;
let user2: string;
let eventA: string;
let eventB: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  clock.set(NOW);
  admin = await adminToken(app);
  user1 = await userToken(app, 'one@example.com');
  user2 = await userToken(app, 'two@example.com');
  eventA = (await seedEvent({ name: 'Event A', code: 'ADM-A', price: 100, seatsAvailable: 50 })).id;
  eventB = (await seedEvent({ name: 'Event B', code: 'ADM-B', price: 50, seatsAvailable: 50 })).id;

  await bookReq(app, user1, eventA, { tickets: 2 }); // 200
  const second = await bookReq(app, user2, eventA, { tickets: 3 }); // 300, then cancelled
  await cancelReq(app, user2, second.body.booking.id);
  await bookReq(app, user1, eventB, { tickets: 1 }); // 50
});
afterEach(clearDb);
afterAll(closeTestDb);

describe('GET /api/admin/stats', () => {
  it('summarises confirmed revenue, tickets, bookings and the top events', async () => {
    const res = await request(app).get('/api/admin/stats').set(bearer(admin));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      revenue: 250,
      ticketsSold: 3,
      confirmedBookings: 2,
      cancelledBookings: 1,
      upcomingEvents: 2,
    });
    expect(res.body.topEvents).toHaveLength(2);
    expect(res.body.topEvents[0]).toMatchObject({ code: 'ADM-A', name: 'Event A', tickets: 2, revenue: 200 });
    expect(res.body.topEvents[1]).toMatchObject({ code: 'ADM-B', tickets: 1, revenue: 50 });
  });

  it('returns zeros and no top events when there are no confirmed bookings', async () => {
    await Booking.deleteMany({});
    const res = await request(app).get('/api/admin/stats').set(bearer(admin));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ revenue: 0, ticketsSold: 0, confirmedBookings: 0, cancelledBookings: 0 });
    expect(res.body.topEvents).toEqual([]);
  });

  it('rejects a normal user (403) and no token (401)', async () => {
    expect((await request(app).get('/api/admin/stats').set(bearer(user1))).status).toBe(403);
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
  });
});

describe('GET /api/admin/events/:id/bookings', () => {
  it('lists every booking of the event with the customer, newest first', async () => {
    const res = await request(app).get(`/api/admin/events/${eventA}/bookings`).set(bearer(admin));

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(2);
    const byEmail = Object.fromEntries(res.body.bookings.map((b: { user: { email: string } }) => [b.user.email, b]));
    expect(byEmail['one@example.com']).toMatchObject({ tickets: 2, totalPrice: 200, status: 'CONFIRMED' });
    expect(byEmail['two@example.com']).toMatchObject({ tickets: 3, totalPrice: 300, status: 'CANCELLED' });
    expect(byEmail['one@example.com'].reference).toMatch(/^TKT-[0-9A-F]{8}$/);
  });

  it('returns an empty list for an event nobody booked', async () => {
    const empty = (await seedEvent({ code: 'ADM-C' })).id;
    const res = await request(app).get(`/api/admin/events/${empty}/bookings`).set(bearer(admin));
    expect(res.body.bookings).toEqual([]);
  });

  it('returns 404 for an unknown or malformed event id', async () => {
    expect((await request(app).get('/api/admin/events/64b7f0f0f0f0f0f0f0f0f0f0/bookings').set(bearer(admin))).status).toBe(404);
    expect((await request(app).get('/api/admin/events/abc/bookings').set(bearer(admin))).status).toBe(404);
  });

  it('rejects a normal user (403)', async () => {
    expect((await request(app).get(`/api/admin/events/${eventA}/bookings`).set(bearer(user1))).status).toBe(403);
  });
});
