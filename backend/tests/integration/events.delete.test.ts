import request from 'supertest';
import { createApp } from '../../src/app';
import { Event } from '../../src/models/Event';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { bookReq, cancelReq } from '../helpers/bookings';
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
  id = (await seedEvent()).id;
});
afterEach(clearDb);
afterAll(closeTestDb);

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event (204, no body)', async () => {
    const res = await request(app).delete(`/api/events/${id}`).set(bearer(admin));
    expect(res.status).toBe(204);
    expect(await Event.findById(id)).toBeNull();
  });

  it('returns 404 when deleting the same event twice', async () => {
    await request(app).delete(`/api/events/${id}`).set(bearer(admin));
    const res = await request(app).delete(`/api/events/${id}`).set(bearer(admin));
    expect(res.status).toBe(404);
  });

  it('returns 404 for a malformed id', async () => {
    const res = await request(app).delete('/api/events/abc').set(bearer(admin));
    expect(res.status).toBe(404);
  });

  it('rejects a non-admin (403) and keeps the event', async () => {
    const res = await request(app).delete(`/api/events/${id}`).set(bearer(user));
    expect(res.status).toBe(403);
    expect(await Event.countDocuments()).toBe(1);
  });

  it('rejects a missing token (401)', async () => {
    const res = await request(app).delete(`/api/events/${id}`);
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/events/:id when bookings exist', () => {
  it('blocks deletion while a confirmed booking exists (409) and keeps the event', async () => {
    await bookReq(app, user, id, { tickets: 1 });

    const res = await request(app).delete(`/api/events/${id}`).set(bearer(admin));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    expect(await Event.findById(id)).not.toBeNull();
  });

  it('allows deletion once every booking has been cancelled', async () => {
    const booked = await bookReq(app, user, id, { tickets: 1 });
    await cancelReq(app, user, booked.body.booking.id);

    const res = await request(app).delete(`/api/events/${id}`).set(bearer(admin));

    expect(res.status).toBe(204);
    expect(await Event.findById(id)).toBeNull();
  });
});
