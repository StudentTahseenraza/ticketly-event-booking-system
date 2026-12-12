import request from 'supertest';
import { createApp } from '../../src/app';
import { Booking } from '../../src/models/Booking';
import { Event } from '../../src/models/Event';
import { userToken } from '../helpers/auth';
import { bookReq } from '../helpers/bookings';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const clock = new TestClock(NOW);
const app = createApp({ clock });
let user: string;
let eventId: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  clock.set(NOW);
  user = await userToken(app);
  eventId = (await seedEvent({ seatsAvailable: 10 })).id;
});
afterEach(clearDb);
afterAll(closeTestDb);

/** The core guarantee: a rejected request changes nothing. */
async function expectNothingChanged(id: string, seats: number) {
  expect((await Event.findById(id))?.seatsAvailable).toBe(seats);
  expect(await Booking.countDocuments()).toBe(0);
}

describe('POST /api/events/:id/book (rejections)', () => {
  it.each([
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -1 }],
    ['fractional', { tickets: 1.5 }],
    ['a numeric string', { tickets: '2' }],
    ['null', { tickets: null }],
    ['a boolean', { tickets: true }],
    ['an array', { tickets: [2] }],
    ['missing', {}],
  ])('rejects tickets that are %s with 400 and changes nothing', async (_label, body) => {
    const res = await bookReq(app, user, eventId, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    await expectNothingChanged(eventId, 10);
  });

  it('rejects more tickets than seats available (409 INSUFFICIENT_SEATS) and changes nothing', async () => {
    const res = await bookReq(app, user, eventId, { tickets: 11 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
    expect(res.body.error.message).toMatch(/10/);
    await expectNothingChanged(eventId, 10);
  });

  it('rejects a sold-out event (409 SOLD_OUT)', async () => {
    const soldOut = (await seedEvent({ seatsAvailable: 0 })).id;
    const res = await bookReq(app, user, soldOut, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SOLD_OUT');
    await expectNothingChanged(soldOut, 0);
  });

  it('rejects an event that already started (409 EVENT_STARTED)', async () => {
    const past = (await seedEvent({ startsAt: new Date('2026-12-01T10:00:00Z') })).id;
    const res = await bookReq(app, user, past, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    await expectNothingChanged(past, 100);
  });

  it('rejects an event that starts exactly now', async () => {
    const now = (await seedEvent({ startsAt: NOW })).id;
    const res = await bookReq(app, user, now, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('rejects booking once the clock reaches the start time', async () => {
    expect((await bookReq(app, user, eventId, { tickets: 1 })).status).toBe(201);

    clock.set(new Date('2027-01-15T18:00:00.000Z')); // the seeded event's start
    const res = await bookReq(app, user, eventId, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect((await Event.findById(eventId))?.seatsAvailable).toBe(9);
  });

  it('returns 404 for an unknown event and for a malformed id', async () => {
    expect((await bookReq(app, user, '64b7f0f0f0f0f0f0f0f0f0f0', { tickets: 1 })).status).toBe(404);
    expect((await bookReq(app, user, 'abc', { tickets: 1 })).status).toBe(404);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('requires authentication', async () => {
    const res = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });
});
