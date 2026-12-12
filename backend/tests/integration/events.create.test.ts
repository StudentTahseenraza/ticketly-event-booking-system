import request from 'supertest';
import { createApp } from '../../src/app';
import { Event } from '../../src/models/Event';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { NOW, validEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const clock = new TestClock(NOW);
const app = createApp({ clock });
let admin: string;
let user: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  clock.set(NOW);
  admin = await adminToken(app);
  user = await userToken(app);
});
afterEach(clearDb);
afterAll(closeTestDb);

const create = (token: string | null, body: object) => {
  const req = request(app).post('/api/events');
  if (token) req.set(bearer(token));
  return req.send(body);
};

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const res = await create(admin, validEvent());

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      code: 'CONC-001',
      name: 'Rock Night',
      venue: 'Hitex Arena',
      category: 'concert',
      startsAt: '2027-01-15T18:00:00.000Z',
      price: 1500,
      seatsAvailable: 100,
    });
    expect(res.body.event.id).toEqual(expect.any(String));
    expect(await Event.countDocuments()).toBe(1);
  });

  it('normalises the event code to trimmed upper case', async () => {
    const res = await create(admin, validEvent({ code: '  conc-001 ' }));
    expect(res.status).toBe(201);
    expect(res.body.event.code).toBe('CONC-001');
  });

  it('rejects a request without a token (401)', async () => {
    const res = await create(null, validEvent());
    expect(res.status).toBe(401);
  });

  it('rejects a non-admin (403) and stores nothing', async () => {
    const res = await create(user, validEvent());
    expect(res.status).toBe(403);
    expect(await Event.countDocuments()).toBe(0);
  });

  it('rejects a duplicate code with 409, whatever its case', async () => {
    await create(admin, validEvent());
    const res = await create(admin, validEvent({ code: 'conc-001', name: 'Another' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    expect(res.body.error.message).toMatch(/code/i);
    expect(await Event.countDocuments()).toBe(1);
  });

  it.each([
    ['empty body', {}],
    ['empty name', validEvent({ name: '' })],
    ['code with illegal characters', validEvent({ code: 'no spaces!' })],
    ['unknown category', validEvent({ category: 'party' })],
    ['negative price', validEvent({ price: -1 })],
    ['price with 3 decimals', validEvent({ price: 10.123 })],
    ['price as string', validEvent({ price: '10' })],
    ['zero seats', validEvent({ seatsAvailable: 0 })],
    ['fractional seats', validEvent({ seatsAvailable: 1.5 })],
    ['seats as string', validEvent({ seatsAvailable: '10' })],
    ['unparseable date', validEvent({ startsAt: 'tomorrow' })],
    ['date without timezone', validEvent({ startsAt: '2027-01-15T18:00:00' })],
    ['date in the past', validEvent({ startsAt: '2026-12-01T10:00:00.000Z' })],
    ['date exactly now', validEvent({ startsAt: NOW.toISOString() })],
  ])('rejects %s with 400 and stores nothing', async (_label, body) => {
    const res = await create(admin, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await Event.countDocuments()).toBe(0);
  });
});
