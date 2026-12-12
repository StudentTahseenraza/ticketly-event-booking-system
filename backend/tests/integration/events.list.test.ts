import request from 'supertest';
import { createApp } from '../../src/app';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { NOW, seedEvent, validEvent } from '../helpers/events';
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

const list = () => request(app).get('/api/events').set(bearer(user));
const names = (body: { events: { name: string }[] }) => body.events.map((e) => e.name);

describe('GET /api/events', () => {
  it('returns only upcoming events, earliest first', async () => {
    await seedEvent({ name: 'Later', startsAt: new Date('2027-03-01T10:00:00Z') });
    await seedEvent({ name: 'Past', startsAt: new Date('2026-12-01T10:00:00Z') });
    await seedEvent({ name: 'Sooner', startsAt: new Date('2027-01-05T10:00:00Z') });

    const res = await list();

    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(['Sooner', 'Later']);
  });

  it('excludes an event that starts exactly now', async () => {
    await seedEvent({ name: 'Starting now', startsAt: NOW });
    const res = await list();
    expect(res.body.events).toEqual([]);
  });

  it('keeps sold-out events visible with zero seats', async () => {
    await seedEvent({ name: 'Sold out', seatsAvailable: 0 });
    const res = await list();
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].seatsAvailable).toBe(0);
  });

  it('drops an event once the clock passes its start time', async () => {
    await request(app).post('/api/events').set(bearer(admin)).send(validEvent());
    expect((await list()).body.events).toHaveLength(1);

    clock.set(new Date('2027-01-15T18:00:01.000Z'));
    expect((await list()).body.events).toHaveLength(0);
  });

  it('returns an empty list when there are no events', async () => {
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ events: [] });
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });
});
