import request from 'supertest';
import { createApp } from '../../src/app';
import { Event } from '../../src/models/Event';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const clock = new TestClock(NOW);
const app = createApp({ clock });
let admin: string;
let user: string;
let id: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  clock.set(NOW);
  admin = await adminToken(app);
  user = await userToken(app);
  id = (await seedEvent({ code: 'UPD-1', name: 'Original' })).id;
});
afterEach(clearDb);
afterAll(closeTestDb);

const put = (token: string, body: object, target = () => id) =>
  request(app).put(`/api/events/${target()}`).set(bearer(token)).send(body);

describe('PUT /api/events/:id', () => {
  it('updates only the provided fields', async () => {
    const res = await put(admin, { name: 'Renamed', price: 999 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ id, name: 'Renamed', price: 999, venue: 'Hitex Arena', code: 'UPD-1' });
    expect((await Event.findById(id))?.name).toBe('Renamed');
  });

  it('allows an event to keep its own code', async () => {
    const res = await put(admin, { code: 'upd-1', name: 'Same code' });
    expect(res.status).toBe(200);
    expect(res.body.event.code).toBe('UPD-1');
  });

  it('ignores seatsAvailable (seats change only via booking and add-seats)', async () => {
    const res = await put(admin, { name: 'X', seatsAvailable: 5 });
    expect(res.status).toBe(200);
    expect((await Event.findById(id))?.seatsAvailable).toBe(100);
  });

  it('rejects a code that belongs to another event with 409 and changes nothing', async () => {
    await seedEvent({ code: 'TAKEN' });
    const res = await put(admin, { code: 'taken', name: 'Should not save' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    const stored = await Event.findById(id);
    expect(stored?.code).toBe('UPD-1');
    expect(stored?.name).toBe('Original');
  });

  it('returns 404 for an unknown id and for a malformed id', async () => {
    expect((await put(admin, { name: 'X' }, () => '64b7f0f0f0f0f0f0f0f0f0f0')).status).toBe(404);
    expect((await put(admin, { name: 'X' }, () => 'abc')).status).toBe(404);
  });

  it('rejects a non-admin (403) and a missing token (401)', async () => {
    expect((await put(user, { name: 'X' })).status).toBe(403);
    const res = await request(app).put(`/api/events/${id}`).send({ name: 'X' });
    expect(res.status).toBe(401);
  });

  it.each([
    ['empty body', {}],
    ['only unknown fields', { seatsAvailable: 5 }],
    ['empty name', { name: '' }],
    ['negative price', { price: -5 }],
    ['unknown category', { category: 'party' }],
    ['date in the past', { startsAt: '2026-12-01T10:00:00.000Z' }],
  ])('rejects %s with 400 and changes nothing', async (_label, body) => {
    const res = await put(admin, body);
    expect(res.status).toBe(400);
    expect((await Event.findById(id))?.name).toBe('Original');
  });
});
