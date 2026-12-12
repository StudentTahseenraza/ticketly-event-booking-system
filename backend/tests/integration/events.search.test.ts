import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer, userToken } from '../helpers/auth';
import { NOW, seedEvent } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp({ clock: new TestClock(NOW) });
let user: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  user = await userToken(app);
  await seedEvent({ name: 'Rock Night', venue: 'Hitex Arena', category: 'concert', price: 1500, startsAt: new Date('2027-01-15T18:00:00Z') });
  await seedEvent({ name: 'Derby Day', venue: 'Gachibowli Stadium', category: 'sports', price: 300, startsAt: new Date('2027-01-20T16:00:00Z') });
  await seedEvent({ name: 'Jazz Evening', venue: 'Shilpakala Vedika', category: 'concert', price: 800, startsAt: new Date('2027-02-10T19:00:00Z') });
  await seedEvent({ name: 'Tech Summit', venue: 'HICC Novotel', category: 'conference', price: 5000, startsAt: new Date('2027-03-05T09:00:00Z') });
  await seedEvent({ name: 'Hamlet', venue: 'Ravindra Bharathi', category: 'theatre', price: 500, startsAt: new Date('2027-04-01T18:00:00Z') });
  await seedEvent({ name: 'Old Rock', category: 'concert', price: 100, startsAt: new Date('2026-11-01T18:00:00Z') }); // past
});
afterEach(clearDb);
afterAll(closeTestDb);

const search = (query: Record<string, string | number> = {}) =>
  request(app).get('/api/events/search').query(query).set(bearer(user));
const names = (body: { events: { name: string }[] }) => body.events.map((e) => e.name);

describe('GET /api/events/search', () => {
  it('returns every upcoming event when no filter is given', async () => {
    const res = await search();
    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(['Rock Night', 'Derby Day', 'Jazz Evening', 'Tech Summit', 'Hamlet']);
  });

  it('never returns past events', async () => {
    expect(names((await search({ name: 'old' })).body)).toEqual([]);
  });

  it('matches name by partial, case-insensitive text', async () => {
    expect(names((await search({ name: 'ROCK' })).body)).toEqual(['Rock Night']);
  });

  it('matches venue by partial, case-insensitive text', async () => {
    expect(names((await search({ venue: 'hicc' })).body)).toEqual(['Tech Summit']);
  });

  it('filters by category', async () => {
    expect(names((await search({ category: 'sports' })).body)).toEqual(['Derby Day']);
  });

  it('filters by minimum price (inclusive)', async () => {
    expect(names((await search({ minPrice: 800 })).body)).toEqual(['Rock Night', 'Jazz Evening', 'Tech Summit']);
  });

  it('filters by maximum price (inclusive)', async () => {
    expect(names((await search({ maxPrice: 500 })).body)).toEqual(['Derby Day', 'Hamlet']);
  });

  it('filters by a price range', async () => {
    const res = await search({ minPrice: 500, maxPrice: 1500 });
    expect(names(res.body)).toEqual(['Rock Night', 'Jazz Evening', 'Hamlet']);
  });

  it('filters by date range and treats a date-only endDate as the whole day', async () => {
    const res = await search({ startDate: '2027-01-16', endDate: '2027-02-10' });
    expect(names(res.body)).toEqual(['Derby Day', 'Jazz Evening']);
  });

  it('combines filters with AND', async () => {
    const res = await search({ category: 'concert', maxPrice: 1000 });
    expect(names(res.body)).toEqual(['Jazz Evening']);
  });

  it('treats regex characters as plain text', async () => {
    expect(names((await search({ name: '.*' })).body)).toEqual([]);
    const res = await search({ name: '(' });
    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('ignores empty filters', async () => {
    const res = await search({ name: '', category: '', minPrice: '' });
    expect(names(res.body)).toHaveLength(5);
  });

  it.each([
    ['unknown category', { category: 'party' }],
    ['non-numeric minPrice', { minPrice: 'abc' }],
    ['negative minPrice', { minPrice: -1 }],
    ['minPrice above maxPrice', { minPrice: 900, maxPrice: 100 }],
    ['garbage endDate', { endDate: 'garbage' }],
    ['startDate after endDate', { startDate: '2027-03-01', endDate: '2027-02-01' }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/events/search');
    expect(res.status).toBe(401);
  });
});
