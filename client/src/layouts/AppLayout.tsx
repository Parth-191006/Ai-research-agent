import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, LayoutDashboard, LogOut, Menu, Plus, X } from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';
import { initials } from '../utils/format';

const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/new', label: 'New research', icon: Plus, end: false },
  { to: '/app/saved', label: 'Saved reports', icon: Bookmark, end: false },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-card text-ink">
      <div className="flex h-[4.5rem] items-center justify-between border-b border-line px-5">
        <Logo to="/app" />
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-paper hover:text-ink lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-5" aria-label="Workspace">
        <p className="px-3 pb-2.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-faint">Workspace</p>
        <div className="space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'group flex min-h-11 items-center gap-3 rounded-2xl px-3.5 py-2.5 text-base font-medium transition-all duration-150',
                  isActive
                    ? 'bg-ink text-white shadow-card'
                    : 'text-muted hover:bg-paper hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                      isActive ? 'bg-highlight text-ink' : 'bg-paper text-muted group-hover:bg-card group-hover:text-brand-600',
                    )}
                  >
                    <item.icon className="h-4 w-4" aria-hidden />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="mt-7 rounded-2xl border border-line bg-paper p-4">
          <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink">
            <span className="h-2 w-2 rounded-full bg-brand-500" aria-hidden />
            How Vellum works
          </span>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            Every stage is logged from real events. Every claim in a report links to the page it came from.
          </p>
        </div>
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-2xl px-1 py-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-[13px] font-bold text-highlight">
            {initials(user?.name || '?')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-ink">{user?.name}</p>
            <p className="truncate text-[13px] text-muted">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-brand-50 hover:text-brand-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex h-[4.5rem] items-center justify-between border-b border-line bg-card px-4 lg:hidden">
        <Logo to="/app" />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink transition hover:bg-line"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-card shadow-lift animate-float-in">{sidebar}</div>
        </div>
      )}

      <div className="lg:pl-64">
        <Outlet />
      </div>
    </div>
  );
}
