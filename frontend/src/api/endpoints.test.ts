import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi, bookingsApi, eventsApi, wishlistApi } from './endpoints';
import { makeBooking, makeEvent } from '../test/factories';

const fetchMock = vi.fn();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('endpoints', () => {
  it('eventsApi.search returns the page and sends filters, sorting and paging', async () => {
    fetchMock.mockResolvedValue(json({ events: [makeEvent()], total: 7, page: 2, limit: 3, totalPages: 3 }));
    const page = await eventsApi.search({ category: 'concert' }, { sortBy: 'price', order: 'desc', page: 2, limit: 3 });
    expect(page.events).toHaveLength(1);
    expect(page.total).toBe(7);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?category=concert&sortBy=price&order=desc&page=2&limit=3');
  });

  it('wishlistApi saves, removes and lists', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await wishlistApi.add('e1');
    await wishlistApi.remove('e1');
    expect(fetchMock.mock.calls[0]).toEqual(['/api/wishlist/e1', expect.objectContaining({ method: 'PUT' })]);
    expect(fetchMock.mock.calls[1]).toEqual(['/api/wishlist/e1', expect.objectContaining({ method: 'DELETE' })]);

    fetchMock.mockResolvedValue(json({ items: [{ event: makeEvent(), savedAt: 'x', nowAvailable: false }] }));
    expect(await wishlistApi.list()).toHaveLength(1);
  });

  it('adminApi loads stats and the bookings of an event', async () => {
    fetchMock.mockResolvedValue(json({ revenue: 5, topEvents: [] }));
    expect((await adminApi.stats()).revenue).toBe(5);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/stats');

    fetchMock.mockResolvedValue(json({ bookings: [{ id: 'b1' }] }));
    expect(await adminApi.eventBookings('e1')).toHaveLength(1);
    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/events/e1/bookings');
  });

  it('bookingsApi.book posts the ticket count and unwraps the booking', async () => {
    fetchMock.mockResolvedValue(json({ booking: makeBooking() }, 201));
    const booking = await bookingsApi.book('e1', 2);
    expect(booking.id).toBe('b1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/e1/book');
    expect(JSON.parse(init.body)).toEqual({ tickets: 2 });
  });

  it('bookingsApi.cancel posts to the cancel route', async () => {
    fetchMock.mockResolvedValue(json({ booking: makeBooking({ status: 'CANCELLED', canCancel: false }) }));
    const booking = await bookingsApi.cancel('b1');
    expect(booking.status).toBe('CANCELLED');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/bookings/b1/cancel');
  });

  it('eventsApi.addSeats posts the seat count', async () => {
    fetchMock.mockResolvedValue(json({ event: makeEvent({ seatsAvailable: 150 }) }));
    const event = await eventsApi.addSeats('e1', 50);
    expect(event.seatsAvailable).toBe(150);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ seats: 50 });
  });

  it('eventsApi.remove resolves with nothing on 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(eventsApi.remove('e1')).resolves.toBeUndefined();
  });
});
