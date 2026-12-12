import type { ReactNode } from 'react';
import { cardClass } from './ui';

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 bg-indigo-600 p-4">
      <div className="w-full max-w-md">
        <p className="mb-6 text-center text-2xl font-bold text-white">🎟 Ticketly</p>
        <div className={`${cardClass} p-8`}>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-sm text-indigo-100">{footer}</p>
      </div>
    </main>
  );
}
