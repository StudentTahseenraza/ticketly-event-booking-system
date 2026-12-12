import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useWishlist } from '../wishlist/WishlistContext';
import { ThemeToggle } from './ThemeToggle';
import { btnSecondary } from './ui';

const topLink = ({ isActive }: { isActive: boolean }) =>
  `relative rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
  }`;

const tabLink = ({ isActive }: { isActive: boolean }) =>
  `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium transition ${
    isActive ? 'text-indigo-600' : 'text-slate-500'
  }`;

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      aria-label={`${count} saved event${count === 1 ? '' : 's'} with seats available`}
      className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-xs font-semibold text-white"
    >
      {count}
    </span>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const { availableCount } = useWishlist();
  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <NavLink to="/" className="text-lg font-bold text-indigo-600">
            🎟 Ticketly
          </NavLink>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={topLink}>Events</NavLink>
            <NavLink to="/saved" className={topLink}>
              Saved
              <Badge count={availableCount} />
            </NavLink>
            <NavLink to="/bookings" className={topLink}>My Bookings</NavLink>
            {isAdmin && <NavLink to="/admin" className={topLink}>Admin</NavLink>}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="hidden text-sm text-slate-500 lg:inline">{user?.name}</span>
            <button type="button" onClick={logout} className={btnSecondary}>
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 pb-28 md:pb-10">
        <Outlet />
      </main>

      {/* Phone navigation: a bottom tab bar */}
      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <NavLink to="/" end className={tabLink}>
          <span aria-hidden="true" className="text-xl">🏠</span>
          Events
        </NavLink>
        <NavLink to="/saved" className={tabLink}>
          <span aria-hidden="true" className="text-xl">♥</span>
          <span>
            Saved
            <Badge count={availableCount} />
          </span>
        </NavLink>
        <NavLink to="/bookings" className={tabLink}>
          <span aria-hidden="true" className="text-xl">🎟</span>
          Bookings
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" className={tabLink}>
            <span aria-hidden="true" className="text-xl">⚙️</span>
            Admin
          </NavLink>
        )}
      </nav>
    </div>
  );
}
