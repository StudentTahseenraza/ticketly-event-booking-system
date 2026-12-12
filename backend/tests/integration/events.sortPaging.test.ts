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
  await seedEvent({ name: 'A', price: 500, seatsAvailable: 10, startsAt: new Date('2027-01-10T10:00:00Z') });
  await seedEvent({ name: 'B', price: 100, seatsAvailable: 300, startsAt: new Date('2027-01-11T10:00:00Z') });
  await seedEvent({ name: 'C', price: 900, seatsAvailable: 50, startsAt: new Date('2027-01-12T10:00:00Z') });
  await seedEvent({ name: 'D', price: 300, seatsAvailable: 0, startsAt: new Date('2027-01-13T10:00:00Z') });
  await seedEvent({ name: 'E', price: 700, seatsAvailable: 120, startsAt: new Date('2027-01-14T10:00:00Z') });
});
afterEach(clearDb);
afterAll(closeTestDb);

const search = (query: Record<string, string | number> = {}) =>
  request(app).get('/api/events/search').query(query).set(bearer(user));
const names = (body: { events: { name: string }[] }) => body.events.map((e) => e.name).join('');

describe('GET /api/events/search sorting', () => {
  it('sorts by date ascending by default', async () => {
    expect(names((await search()).body)).toBe('ABCDE');
  });
  it('sorts by date descending', async () => {
    expect(names((await search({ sortBy: 'date', order: 'desc' })).body)).toBe('EDCBA');
  });
  it('sorts by price ascending', async () => {
    expect(names((await search({ sortBy: 'price', order: 'asc' })).body)).toBe('BDAEC');
  });
  it('sorts by price descending', async () => {
    expect(names((await search({ sortBy: 'price', order: 'desc' })).body)).toBe('CEADB');
  });
  it('sorts by seats left, most first', async () => {
    expect(names((await search({ sortBy: 'seats', order: 'desc' })).body)).toBe('BEC' + 'AD');
  });
  it('combines sorting with filters', async () => {
    expect(names((await search({ minPrice: 300, sortBy: 'price', order: 'asc' })).body)).toBe('DAEC');
  });
});

describe('GET /api/events/search pagination', () => {
  it('returns paging details with the first page', async () => {
    const res = await search({ limit: 2 });
    expect(res.status).toBe(200);
    expect(names(res.body)).toBe('AB');
    expect(res.body).toMatchObject({ total: 5, page: 1, limit: 2, totalPages: 3 });
  });

  it('returns later pages and a short last page', async () => {
    expect(names((await search({ limit: 2, page: 2 })).body)).toBe('CD');
    expect(names((await search({ limit: 2, page: 3 })).body)).toBe('E');
  });

  it('returns an empty page past the end but keeps the total', async () => {
    const res = await search({ limit: 2, page: 9 });
    expect(res.body.events).toEqual([]);
    expect(res.body.total).toBe(5);
  });

  it('counts only matches of the filters in total', async () => {
    const res = await search({ maxPrice: 500, limit: 1 });
    expect(res.body).toMatchObject({ total: 3, totalPages: 3 });
  });

  it('defaults to a sensible page size', async () => {
    expect((await search()).body.limit).toBe(12);
  });

  it.each([
    ['page 0', { page: 0 }],
    ['limit 0', { limit: 0 }],
    ['limit above 100', { limit: 101 }],
    ['a fractional page', { page: 1.5 }],
    ['an unknown sortBy', { sortBy: 'colour' }],
    ['an unknown order', { order: 'sideways' }],
  ])('rejects %s with 400', async (_label, query) => {
    expect((await search(query)).status).toBe(400);
  });
});
