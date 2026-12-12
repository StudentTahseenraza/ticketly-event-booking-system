import type { ReactNode } from 'react';
import { btnPrimary, cardClass } from './ui';

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className={`${cardClass} p-8 text-center`}>
      <p className="font-medium text-rose-700">{message}</p>
      <button type="button" onClick={onRetry} className={`${btnPrimary} mt-4`}>
        Try again
      </button>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className={`${cardClass} p-10 text-center`}>
      <p className="text-4xl" aria-hidden="true">
        🎭
      </p>
      <h3 className="mt-3 text-lg font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SkeletonCards({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`${cardClass} animate-pulse space-y-3 p-5`}>
          <div className="h-4 w-1/4 rounded bg-slate-200" />
          <div className="h-6 w-3/4 rounded bg-slate-200" />
          <div className="h-4 w-1/2 rounded bg-slate-200" />
          <div className="h-10 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}
