import request from 'supertest';
import { createApp } from '../../src/app';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp({ clock: new TestClock(NOW) });
let user: string;
let other: string;
let eventId: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  user = await userToken(app, 'user@example.com');
  other = await userToken(app, 'other@example.com');
  eventId = (await seedEvent({ name: 'Saved One' })).id;
});
afterEach(clearDb);
afterAll(closeTestDb);

const save = (token: string, id = eventId) => request(app).put(`/api/wishlist/${id}`).set(bearer(token));
const unsave = (token: string, id = eventId) => request(app).delete(`/api/wishlist/${id}`).set(bearer(token));
const list = (token: string) => request(app).get('/api/wishlist').set(bearer(token));

describe('wishlist', () => {
  it('saves an event and lists it with its details', async () => {
    expect((await save(user)).status).toBe(204);

    const res = await list(user);
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({ event: { id: eventId, name: 'Saved One' }, nowAvailable: false });
  });

  it('is idempotent: saving twice keeps one entry', async () => {
    await save(user);
    expect((await save(user)).status).toBe(204);
    expect((await list(user)).body.items).toHaveLength(1);
  });

  it('removes a saved event, and removing again is harmless', async () => {
    await save(user);
    expect((await unsave(user)).status).toBe(204);
    expect((await unsave(user)).status).toBe(204);
    expect((await list(user)).body.items).toEqual([]);
  });

  it("keeps each user's list private", async () => {
    await save(user);
    expect((await list(other)).body.items).toEqual([]);
  });

  it('returns 404 when saving an unknown event and for a malformed id', async () => {
    expect((await save(user, '64b7f0f0f0f0f0f0f0f0f0f0')).status).toBe(404);
    expect((await save(user, 'abc')).status).toBe(404);
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/wishlist')).status).toBe(401);
    expect((await request(app).put(`/api/wishlist/${eventId}`)).status).toBe(401);
  });

  it('flags a sold-out event as back in stock once seats are added', async () => {
    const soldOut = (await seedEvent({ name: 'Sold Out', seatsAvailable: 0 })).id;
    await save(user, soldOut);
    expect((await list(user)).body.items[0].nowAvailable).toBe(false);

    const admin = await adminToken(app);
    await request(app).post(`/api/events/${soldOut}/add-seats`).set(bearer(admin)).send({ seats: 5 });

    expect((await list(user)).body.items[0].nowAvailable).toBe(true);
  });

  it('does not flag an event that had seats when it was saved', async () => {
    await save(user);
    expect((await list(user)).body.items[0].nowAvailable).toBe(false);
  });

  it('drops entries whose event was deleted', async () => {
    await save(user);
    const admin = await adminToken(app);
    await request(app).delete(`/api/events/${eventId}`).set(bearer(admin));
    expect((await list(user)).body.items).toEqual([]);
  });
});
