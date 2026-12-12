import request from 'supertest';
import { createApp } from '../../src/app';
import { Booking } from '../../src/models/Booking';
import { Event } from '../../src/models/Event';
import { adminToken, userToken } from '../helpers/auth';
import { bookReq, cancelReq } from '../helpers/bookings';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const clock = new TestClock(NOW);
const app = createApp({ clock });
let owner: string;
let other: string;
let admin: string;
let eventId: string;
let bookingId: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  clock.set(NOW);
  admin = await adminToken(app);
  owner = await userToken(app, 'owner@example.com');
  other = await userToken(app, 'other@example.com');
  eventId = (await seedEvent({ price: 100, seatsAvailable: 100 })).id;
  bookingId = (await bookReq(app, owner, eventId, { tickets: 4 })).body.booking.id; // seats: 96
});
afterEach(clearDb);
afterAll(closeTestDb);

const seatsLeft = async () => (await Event.findById(eventId))?.seatsAvailable;
const statusOf = async () => (await Booking.findById(bookingId))?.status;

describe('POST /api/bookings/:id/cancel', () => {
  it('lets the owner cancel, marks it cancelled and returns the tickets to the event', async () => {
    clock.set(new Date('2026-12-11T09:00:00.000Z'));
    const res = await cancelReq(app, owner, bookingId);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({
      id: bookingId,
      status: 'CANCELLED',
      canCancel: false,
      cancelledAt: '2026-12-11T09:00:00.000Z',
    });
    expect(res.body.booking.event.seatsAvailable).toBe(100);
    expect(await statusOf()).toBe('CANCELLED');
    expect(await seatsLeft()).toBe(100);
  });

  it('refuses another user (403) and changes nothing', async () => {
    const res = await cancelReq(app, other, bookingId);

    expect(res.status).toBe(403);
    expect(await statusOf()).toBe('CONFIRMED');
    expect(await seatsLeft()).toBe(96);
  });

  it('refuses even an admin: only the user who made the booking can cancel', async () => {
    const res = await cancelReq(app, admin, bookingId);
    expect(res.status).toBe(403);
    expect(await statusOf()).toBe('CONFIRMED');
  });

  it('rejects a second cancellation (409) and does not return seats twice', async () => {
    await cancelReq(app, owner, bookingId);
    const res = await cancelReq(app, owner, bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsLeft()).toBe(100);
  });

  it('lets exactly one of two simultaneous cancels win', async () => {
    const [a, b] = await Promise.all([
      cancelReq(app, owner, bookingId),
      cancelReq(app, owner, bookingId),
    ]);

    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(await seatsLeft()).toBe(100); // restored once, not twice
  });

  it('rejects cancelling once the event has started (409 EVENT_STARTED)', async () => {
    clock.set(new Date('2027-01-15T18:00:01.000Z'));
    const res = await cancelReq(app, owner, bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await statusOf()).toBe('CONFIRMED');
    expect(await seatsLeft()).toBe(96);
  });

  it('rejects cancelling at the exact start time', async () => {
    clock.set(new Date('2027-01-15T18:00:00.000Z'));
    const res = await cancelReq(app, owner, bookingId);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('frees seats so another user can book them', async () => {
    const small = (await seedEvent({ seatsAvailable: 2 })).id;
    const mine = (await bookReq(app, owner, small, { tickets: 2 })).body.booking.id;
    expect((await bookReq(app, other, small, { tickets: 1 })).body.error.code).toBe('SOLD_OUT');

    await cancelReq(app, owner, mine);

    expect((await bookReq(app, other, small, { tickets: 2 })).status).toBe(201);
  });

  it('returns 404 for an unknown booking and for a malformed id', async () => {
    expect((await cancelReq(app, owner, '64b7f0f0f0f0f0f0f0f0f0f0')).status).toBe(404);
    expect((await cancelReq(app, owner, 'abc')).status).toBe(404);
  });

  it('requires authentication', async () => {
    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`);
    expect(res.status).toBe(401);
    expect(await statusOf()).toBe('CONFIRMED');
  });
});
