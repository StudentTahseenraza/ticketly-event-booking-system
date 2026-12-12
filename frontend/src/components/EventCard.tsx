import { formatDateTime, formatPrice } from '../lib/format';
import { getEventStatus, type EventStatus } from '../lib/eventStatus';
import type { Category, EventItem } from '../types';
import { btnPrimary, cardClass } from './ui';

interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
}

// Full class names so Tailwind can see them.
const CATEGORY_STYLES: Record<Category, { bar: string; badge: string }> = {
  concert: { bar: 'bg-fuchsia-500', badge: 'bg-fuchsia-50 text-fuchsia-700' },
  conference: { bar: 'bg-sky-500', badge: 'bg-sky-50 text-sky-700' },
  sports: { bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700' },
  theatre: { bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700' },
  other: { bar: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700' },
};

const BUTTON_LABEL: Record<EventStatus, string> = {
  AVAILABLE: 'Book tickets',
  SOLD_OUT: 'Sold out',
  STARTED: 'Event started',
};

function seatsText(event: EventItem, status: EventStatus): { text: string; className: string } {
  if (status === 'STARTED') return { text: 'Already started', className: 'text-slate-500' };
  if (status === 'SOLD_OUT') return { text: 'Sold out', className: 'text-rose-600' };
  if (event.seatsAvailable <= 10) return { text: `Only ${event.seatsAvailable} left`, className: 'text-amber-600' };
  return { text: `${event.seatsAvailable} seats left`, className: 'text-slate-500' };
}

export function EventCard({ event, now, onBook }: EventCardProps) {
  const status = getEventStatus(event, now);
  const style = CATEGORY_STYLES[event.category];
  const seats = seatsText(event, status);

  return (
    <article className={`${cardClass} flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg`}>
      <div className={`h-1.5 ${style.bar}`} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style.badge}`}>{event.category}</span>
          <span className="text-xs text-slate-400">{event.code}</span>
        </div>

        <h3 className="text-lg font-semibold text-slate-900">{event.name}</h3>

        <dl className="space-y-1 text-sm text-slate-600">
          <div className="flex gap-2">
            <dt aria-hidden="true">📍</dt>
            <dd>{event.venue}</dd>
          </div>
          <div className="flex gap-2">
            <dt aria-hidden="true">🗓</dt>
            <dd>
              <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-end justify-between pt-2">
          <p className="text-xl font-bold text-slate-900">{formatPrice(event.price)}</p>
          <p className={`text-xs font-medium ${seats.className}`}>{seats.text}</p>
        </div>

        <button
          type="button"
          className={`${btnPrimary} w-full disabled:bg-slate-200 disabled:text-slate-500 disabled:opacity-100`}
          disabled={status !== 'AVAILABLE'}
          aria-label={`${BUTTON_LABEL[status]} for ${event.name}`}
          onClick={() => onBook(event)}
        >
          {BUTTON_LABEL[status]}
        </button>
      </div>
    </article>
  );
}
