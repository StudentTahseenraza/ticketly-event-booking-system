import { describe, expect, it } from 'vitest';
import { getEventStatus } from './eventStatus';

const NOW = new Date('2026-12-10T10:00:00.000Z');

describe('getEventStatus', () => {
  it('is AVAILABLE for a future event with seats', () => {
    expect(getEventStatus({ startsAt: '2027-01-01T10:00:00.000Z', seatsAvailable: 5 }, NOW)).toBe('AVAILABLE');
  });
  it('is SOLD_OUT for a future event without seats', () => {
    expect(getEventStatus({ startsAt: '2027-01-01T10:00:00.000Z', seatsAvailable: 0 }, NOW)).toBe('SOLD_OUT');
  });
  it('is STARTED once the start time has passed', () => {
    expect(getEventStatus({ startsAt: '2026-12-10T09:59:59.000Z', seatsAvailable: 5 }, NOW)).toBe('STARTED');
  });
  it('is STARTED at the exact start instant (same rule as the API)', () => {
    expect(getEventStatus({ startsAt: NOW.toISOString(), seatsAvailable: 5 }, NOW)).toBe('STARTED');
  });
  it('prefers STARTED over SOLD_OUT', () => {
    expect(getEventStatus({ startsAt: '2026-12-01T10:00:00.000Z', seatsAvailable: 0 }, NOW)).toBe('STARTED');
  });
});
