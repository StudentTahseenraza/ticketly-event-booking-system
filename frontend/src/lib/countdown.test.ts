import { describe, expect, it } from 'vitest';
import { formatCountdown } from './countdown';

const NOW = new Date('2026-12-10T10:00:00.000Z');
const at = (ms: number) => new Date(NOW.getTime() + ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('formatCountdown', () => {
  it('says Started at and after the start instant', () => {
    expect(formatCountdown(at(0), NOW)).toBe('Started');
    expect(formatCountdown(at(-5 * MIN), NOW)).toBe('Started');
  });
  it('says Starting now in the last minute', () => {
    expect(formatCountdown(at(30_000), NOW)).toBe('Starting now');
  });
  it('counts minutes', () => {
    expect(formatCountdown(at(MIN), NOW)).toBe('Starts in 1 minute');
    expect(formatCountdown(at(45 * MIN), NOW)).toBe('Starts in 45 minutes');
  });
  it('counts hours', () => {
    expect(formatCountdown(at(HOUR), NOW)).toBe('Starts in 1 hour');
    expect(formatCountdown(at(23 * HOUR + 30 * MIN), NOW)).toBe('Starts in 23 hours');
  });
  it('counts days', () => {
    expect(formatCountdown(at(DAY), NOW)).toBe('Starts in 1 day');
    expect(formatCountdown(at(10 * DAY + 3 * HOUR), NOW)).toBe('Starts in 10 days');
  });
});
