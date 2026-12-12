import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveSession } from '../auth/session';
import { ApiError, errorMessage, request, setUnauthorizedHandler } from './client';
import { USER } from '../test/factories';

const fetchMock = vi.fn();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  setUnauthorizedHandler(() => undefined);
});
afterEach(() => vi.unstubAllGlobals());

describe('request', () => {
  it('sends a JSON body and the bearer token', async () => {
    saveSession({ token: 'tok', user: USER });
    fetchMock.mockResolvedValue(json({ ok: true }));

    await request('POST', '/api/things', { body: { a: 1 } });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/things');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.headers.Authorization).toBe('Bearer tok');
  });

  it('sends no Authorization header when logged out', async () => {
    fetchMock.mockResolvedValue(json({}));
    await request('GET', '/api/x');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('builds a query string and skips empty values', async () => {
    fetchMock.mockResolvedValue(json({}));
    await request('GET', '/api/events/search', { query: { name: 'rock', venue: '', minPrice: 100, category: undefined } });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=rock&minPrice=100');
  });

  it('returns undefined for 204 responses', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(request('DELETE', '/api/events/1')).resolves.toBeUndefined();
  });

  it('turns the API error shape into an ApiError', async () => {
    fetchMock.mockResolvedValue(json({ error: { code: 'SOLD_OUT', message: 'This event is sold out' } }, 409));

    const err = await request('POST', '/api/events/1/book', { body: { tickets: 1 } }).catch((e) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409, code: 'SOLD_OUT', message: 'This event is sold out' });
  });

  it('reports a network failure with a friendly message', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await request('GET', '/api/x').catch((e) => e);
    expect(err).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it('calls the unauthorized handler on a 401 when a token was sent', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    saveSession({ token: 'expired', user: USER });
    fetchMock.mockResolvedValue(json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } }, 401));

    await request('GET', '/api/bookings/me').catch(() => undefined);

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not treat a failed login (401 without a token) as an expired session', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(json({ error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } }, 401));

    await request('POST', '/api/auth/login', { body: {} }).catch(() => undefined);

    expect(handler).not.toHaveBeenCalled();
  });
});

describe('errorMessage', () => {
  it('joins validation details when present', () => {
    const err = new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', [
      { field: 'price', message: 'Price must be 0 or more' },
      { field: 'name', message: 'Name is required' },
    ]);
    expect(errorMessage(err)).toBe('Price must be 0 or more. Name is required');
  });
  it('uses the message of a plain ApiError', () => {
    expect(errorMessage(new ApiError(409, 'CONFLICT', 'Event code already exists'))).toBe('Event code already exists');
  });
  it('hides unknown errors behind a generic message', () => {
    expect(errorMessage(new Error('stack trace stuff'))).toBe('Something went wrong. Please try again.');
  });
});
