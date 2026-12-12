import { useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { adminApi } from '../api/endpoints';
import { formatPrice } from '../lib/format';
import type { AdminStats as Stats } from '../types';
import { cardClass } from './ui';

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={`${cardClass} p-4`}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

/** Revenue, tickets sold and top events. `refreshKey` reloads it after events change. */
export function AdminStats({ refreshKey = 0 }: { refreshKey?: number }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminApi.stats().then(
      (s) => {
        if (cancelled) return;
        setStats(s);
        setError(null);
      },
      (err) => !cancelled && setError(errorMessage(err)),
    );
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
        Could not load the dashboard: {error}
      </p>
    );
  }
  if (!stats) return <div className="h-28 animate-pulse rounded-2xl bg-slate-200" aria-label="Loading dashboard" aria-busy="true" />;

  const maxTickets = Math.max(1, ...stats.topEvents.map((t) => t.tickets));

  return (
    <section aria-label="Dashboard" className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Revenue" value={formatPrice(stats.revenue) === 'Free' ? '₹0' : formatPrice(stats.revenue)} />
        <StatCard label="Tickets sold" value={stats.ticketsSold} />
        <StatCard label="Confirmed bookings" value={stats.confirmedBookings} />
        <StatCard label="Upcoming events" value={stats.upcomingEvents} />
      </div>

      <div className={`${cardClass} p-5`}>
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Top events by tickets sold</h2>
          <p className="text-xs text-slate-500">{stats.cancelledBookings} cancelled booking{stats.cancelledBookings === 1 ? '' : 's'}</p>
        </div>
        {stats.topEvents.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No confirmed bookings yet.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {stats.topEvents.map((t) => (
              <li key={t.eventId}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-900">{t.name}</span>
                  <span className="text-slate-500">
                    {t.tickets} ticket{t.tickets === 1 ? '' : 's'} · {formatPrice(t.revenue) === 'Free' ? '₹0' : formatPrice(t.revenue)}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${(t.tickets / maxTickets) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
