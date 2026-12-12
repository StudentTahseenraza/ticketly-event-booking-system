const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** "Starts in 3 days", "Starts in 5 hours"… relative to `now`. */
export function formatCountdown(startsAt: string, now: Date): string {
  const ms = new Date(startsAt).getTime() - now.getTime();
  if (ms <= 0) return 'Started';
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'Starting now';
  if (minutes < 60) return `Starts in ${plural(minutes, 'minute')}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Starts in ${plural(hours, 'hour')}`;
  return `Starts in ${plural(Math.floor(hours / 24), 'day')}`;
}
