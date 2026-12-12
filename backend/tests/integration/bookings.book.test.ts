import request from 'supertest';
import { createApp } from '../../src/app';
import { Booking } from '../../src/models/Booking';
import { Event } from '../../src/models/Event';
import { User } from '../../src/models/User';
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
  eventId = (await seedEvent({ price: 100, seatsAvailable: 100 })).id;
});
afterEach(clearDb);
afterAll(closeTestDb);

const seatsLeft = async (id = eventId) => (await Event.findById(id))?.seatsAvailable;

describe('POST /api/events/:id/book (success)', () => {
  it('books tickets and reduces seats by exactly that amount', async () => {
    const res = await bookReq(app, user, eventId, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.booking.event.seatsAvailable).toBe(98);
    expect(await seatsLeft()).toBe(98);
  });

  it('describes the booking in the response', async () => {
    const res = await bookReq(app, user, eventId, { tickets: 2 });

    expect(res.body.booking).toMatchObject({
      eventId,
      tickets: 2,
      unitPrice: 100,
      totalPrice: 200,
      status: 'CONFIRMED',
      cancelledAt: null,
      canCancel: true,
      bookedAt: NOW.toISOString(),
    });
    expect(res.body.booking.id).toEqual(expect.any(String));
  });

  it('stores user, event, tickets, total price, booking time and status', async () => {
    const me = await User.findOne({ email: 'user@example.com' });
    clock.set(new Date('2026-12-10T11:30:00.000Z'));

    const res = await bookReq(app, user, eventId, { tickets: 3 });
    const stored = await Booking.findById(res.body.booking.id).lean();

    expect(stored).toMatchObject({ tickets: 3, unitPrice: 100, totalPrice: 300, status: 'CONFIRMED' });
    expect(stored?.user.toString()).toBe(me?.id);
    expect(stored?.event.toString()).toBe(eventId);
    expect(stored?.bookedAt.toISOString()).toBe('2026-12-10T11:30:00.000Z');
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const res = await bookReq(app, user, eventId, { tickets: 2 });
    await Event.updateOne({ _id: eventId }, { price: 999 });

    const stored = await Booking.findById(res.body.booking.id).lean();
    expect(stored?.unitPrice).toBe(100);
    expect(stored?.totalPrice).toBe(200);
  });

  it('rounds the total to 2 decimals', async () => {
    const cheap = (await seedEvent({ price: 19.99 })).id;
    const res = await bookReq(app, user, cheap, { tickets: 3 });
    expect(res.body.booking.totalPrice).toBe(59.97);
  });

  it('accumulates across several bookings', async () => {
    await bookReq(app, user, eventId, { tickets: 2 });
    await bookReq(app, user, eventId, { tickets: 3 });

    expect(await seatsLeft()).toBe(95);
    expect(await Booking.countDocuments()).toBe(2);
  });

  it('lets a user take the last seats', async () => {
    const res = await bookReq(app, user, eventId, { tickets: 100 });
    expect(res.status).toBe(201);
    expect(await seatsLeft()).toBe(0);
  });

  it('requires authentication', async () => {
    const res = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
    expect(await seatsLeft()).toBe(100);
  });
});
