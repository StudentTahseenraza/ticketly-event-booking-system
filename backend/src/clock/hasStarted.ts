/** An event has started at its start instant, not after it. */
export const hasStarted = (startsAt: Date, now: Date): boolean => startsAt.getTime() <= now.getTime();
