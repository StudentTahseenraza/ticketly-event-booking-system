import { useState } from 'react';
import type { Category, EventItem } from '../types';

// Full class names so Tailwind can see them. (zinc, not slate: slate is remapped in dark mode.)
const POSTER_STYLES: Record<Category, { gradient: string; emoji: string }> = {
  concert: { gradient: 'from-fuchsia-500 to-purple-600', emoji: '🎵' },
  conference: { gradient: 'from-sky-500 to-indigo-600', emoji: '🎤' },
  sports: { gradient: 'from-emerald-500 to-teal-600', emoji: '🏟️' },
  theatre: { gradient: 'from-amber-500 to-orange-600', emoji: '🎭' },
  other: { gradient: 'from-zinc-500 to-zinc-700', emoji: '✨' },
};

/** The event image, or a category-coloured gradient when there is none (or it fails to load). */
export function EventPoster({ event, className = '' }: { event: Pick<EventItem, 'category' | 'imageUrl'>; className?: string }) {
  const [failedUrl, setFailedUrl] = useState('');
  const style = POSTER_STYLES[event.category];

  if (event.imageUrl && failedUrl !== event.imageUrl) {
    return (
      <img
        src={event.imageUrl}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(event.imageUrl)}
        className={`${className} object-cover`}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      data-testid="poster-fallback"
      className={`${className} flex items-center justify-center bg-linear-to-br ${style.gradient}`}
    >
      <span className="text-5xl drop-shadow">{style.emoji}</span>
    </div>
  );
}
