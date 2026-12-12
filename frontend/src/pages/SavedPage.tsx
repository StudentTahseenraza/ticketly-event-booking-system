import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { EventDetailsModal } from '../components/EventDetailsModal';
import { EmptyState } from '../components/StatusViews';
import { btnPrimary } from '../components/ui';
import { useNow } from '../hooks/useNow';
import { useWishlist } from '../wishlist/WishlistContext';

/** Events the user saved. Sold-out ones get a "Back in stock" badge when seats return. */
export function SavedPage() {
  const now = useNow();
  const wishlist = useWishlist();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);

  const selected = wishlist.items.find((i) => i.event.id === selectedId)?.event ?? null;
  const details = wishlist.items.find((i) => i.event.id === detailsId)?.event ?? null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Saved events</h1>
        <p className="text-sm text-slate-500">
          Events you saved. If one was sold out when you saved it, you will see a “Back in stock” badge here (and a
          number on the Saved tab) as soon as seats are available. This is an in-app alert, not an email.
        </p>
      </header>

      {wishlist.items.length === 0 ? (
        <EmptyState
          title="Nothing saved yet"
          description="Tap the heart on an event to keep it here."
          action={<Link to="/" className={btnPrimary}>Browse events</Link>}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.items.map(({ event, nowAvailable }) => (
            <EventCard
              key={event.id}
              event={event}
              now={now}
              badge={nowAvailable ? 'Back in stock!' : undefined}
              saved
              onToggleSave={() => void wishlist.toggle(event)}
              onBook={(e) => setSelectedId(e.id)}
              onDetails={(e) => setDetailsId(e.id)}
            />
          ))}
        </div>
      )}

      {details && (
        <EventDetailsModal
          event={details}
          now={now}
          saved
          onToggleSave={() => void wishlist.toggle(details)}
          onClose={() => setDetailsId(null)}
          onBook={(e) => {
            setDetailsId(null);
            setSelectedId(e.id);
          }}
        />
      )}
      {selected && <BookModal event={selected} onClose={() => setSelectedId(null)} onChanged={() => void wishlist.refresh()} />}
    </div>
  );
}
