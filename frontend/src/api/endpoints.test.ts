import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi, eventsApi } from './endpoints';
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
  it('eventsApi.search unwraps the events array and sends filters', async () => {
    fetchMock.mockResolvedValue(json({ events: [makeEvent()] }));
    const events = await eventsApi.search({ category: 'concert' });
    expect(events).toHaveLength(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?category=concert');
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
