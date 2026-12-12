import { formatCountdown } from '../lib/countdown';
import { formatDateTime, formatPrice } from '../lib/format';
import { getEventStatus, type EventStatus } from '../lib/eventStatus';
import type { Category, EventItem } from '../types';
import { EventPoster } from './EventPoster';
import { btnGhost, btnPrimary, cardClass } from './ui';

export interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
  /** When given, a "Details" button opens the description dialog. */
  onDetails?: (event: EventItem) => void;
  /** When both are given, a heart button saves/unsaves the event. */
  saved?: boolean;
  onToggleSave?: (event: EventItem) => void;
  layout?: 'grid' | 'list';
  /** Small label over the poster, e.g. "Back in stock!". */
  badge?: string;
}

const CATEGORY_BADGE: Record<Category, string> = {
  concert: 'bg-fuchsia-50 text-fuchsia-700',
  conference: 'bg-sky-50 text-sky-700',
  sports: 'bg-emerald-50 text-emerald-700',
  theatre: 'bg-amber-50 text-amber-700',
  other: 'bg-slate-100 text-slate-700',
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

export function EventCard({ event, now, onBook, onDetails, saved, onToggleSave, layout = 'grid', badge }: EventCardProps) {
  const status = getEventStatus(event, now);
  const seats = seatsText(event, status);
  const list = layout === 'list';
  const canSave = onToggleSave !== undefined && saved !== undefined;
  const saveLabel = saved
    ? `Remove ${event.name} from saved`
    : status === 'SOLD_OUT'
      ? `Notify me when ${event.name} has seats`
      : `Save ${event.name}`;

  return (
    <article
      className={`${cardClass} overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg ${
        list ? 'flex flex-col sm:flex-row' : 'flex flex-col'
      }`}
    >
      <div className={`relative ${list ? 'sm:w-56 sm:shrink-0' : ''}`}>
        <EventPoster event={event} className={`w-full ${list ? 'h-36 sm:h-full' : 'h-36'}`} />
        {badge && (
          <span className="absolute bottom-2 left-2 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow">
            {badge}
          </span>
        )}
        {canSave && (
          <button
            type="button"
            aria-label={saveLabel}
            aria-pressed={saved}
            title={saveLabel}
            onClick={() => onToggleSave?.(event)}
            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-lg text-white backdrop-blur transition hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${CATEGORY_BADGE[event.category]}`}>
            {event.category}
          </span>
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

        {status !== 'STARTED' && <p className="text-xs font-medium text-indigo-600">{formatCountdown(event.startsAt, now)}</p>}

        {onDetails && (
          <div>
            <button
              type="button"
              className={btnGhost}
              aria-label={`View details for ${event.name}`}
              onClick={() => onDetails(event)}
            >
              View details
            </button>
          </div>
        )}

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
