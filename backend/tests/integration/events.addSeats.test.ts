import request from 'supertest';
import { createApp } from '../../src/app';
import { Event } from '../../src/models/Event';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp({ clock: new TestClock(NOW) });
let admin: string;
let user: string;
let id: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  admin = await adminToken(app);
  user = await userToken(app);
  id = (await seedEvent({ seatsAvailable: 100 })).id;
});
afterEach(clearDb);
afterAll(closeTestDb);

const addSeats = (token: string, body: object, target = () => id) =>
  request(app).post(`/api/events/${target()}/add-seats`).set(bearer(token)).send(body);

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats and returns the updated event', async () => {
    const res = await addSeats(admin, { seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(150);
    expect((await Event.findById(id))?.seatsAvailable).toBe(150);
  });

  it('is atomic: parallel additions are all counted', async () => {
    await Promise.all([10, 10, 10].map((n) => addSeats(admin, { seats: n })));
    expect((await Event.findById(id))?.seatsAvailable).toBe(130);
  });

  it.each([
    ['zero', { seats: 0 }],
    ['negative', { seats: -5 }],
    ['fractional', { seats: 1.5 }],
    ['a string', { seats: '10' }],
    ['missing', {}],
    ['absurdly large', { seats: 10_000_000 }],
  ])('rejects seats that are %s with 400 and leaves seats unchanged', async (_label, body) => {
    const res = await addSeats(admin, body);
    expect(res.status).toBe(400);
    expect((await Event.findById(id))?.seatsAvailable).toBe(100);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await addSeats(admin, { seats: 5 }, () => '64b7f0f0f0f0f0f0f0f0f0f0');
    expect(res.status).toBe(404);
  });

  it('rejects a non-admin (403) and a missing token (401)', async () => {
    expect((await addSeats(user, { seats: 5 })).status).toBe(403);
    const res = await request(app).post(`/api/events/${id}/add-seats`).send({ seats: 5 });
    expect(res.status).toBe(401);
    expect((await Event.findById(id))?.seatsAvailable).toBe(100);
  });
});
