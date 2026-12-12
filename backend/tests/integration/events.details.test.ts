import request from 'supertest';
import { createApp } from '../../src/app';
import { Event } from '../../src/models/Event';
import { adminToken, bearer, userToken } from '../helpers/auth';
import { NOW, seedEvent, validEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp({ clock: new TestClock(NOW) });
let admin: string;
let user: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  admin = await adminToken(app);
  user = await userToken(app);
});
afterEach(clearDb);
afterAll(closeTestDb);

const create = (body: object) => request(app).post('/api/events').set(bearer(admin)).send(body);

describe('event description and image (both optional)', () => {
  it('stores a description and image link when provided', async () => {
    const res = await create(
      validEvent({ description: '  A great night.  ', imageUrl: 'https://example.com/poster.jpg' }),
    );

    expect(res.status).toBe(201);
    expect(res.body.event.description).toBe('A great night.');
    expect(res.body.event.imageUrl).toBe('https://example.com/poster.jpg');
  });

  it('defaults both to an empty string when omitted', async () => {
    const res = await create(validEvent());
    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({ description: '', imageUrl: '' });
  });

  it('accepts empty strings', async () => {
    const res = await create(validEvent({ description: '', imageUrl: '' }));
    expect(res.status).toBe(201);
  });

  it.each([
    ['a javascript: link', { imageUrl: 'javascript:alert(1)' }],
    ['a non-URL', { imageUrl: 'not a url' }],
    ['an ftp link', { imageUrl: 'ftp://example.com/a.png' }],
    ['a description over 2000 characters', { description: 'x'.repeat(2001) }],
  ])('rejects %s with 400', async (_label, extra) => {
    const res = await create(validEvent(extra));
    expect(res.status).toBe(400);
    expect(await Event.countDocuments()).toBe(0);
  });

  it('can edit and then clear the description', async () => {
    const id = (await seedEvent({ description: 'Old text' })).id;

    const edited = await request(app).put(`/api/events/${id}`).set(bearer(admin)).send({ description: 'New text' });
    expect(edited.body.event.description).toBe('New text');

    const cleared = await request(app).put(`/api/events/${id}`).set(bearer(admin)).send({ description: '' });
    expect(cleared.status).toBe(200);
    expect(cleared.body.event.description).toBe('');
  });

  it('is returned by search so the details dialog can show it', async () => {
    await seedEvent({ name: 'Described', description: 'Bring a jacket.' });
    const res = await request(app).get('/api/events/search').set(bearer(user));
    expect(res.body.events[0].description).toBe('Bring a jacket.');
  });
});
