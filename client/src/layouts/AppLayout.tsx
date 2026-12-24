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
    <div className="flex h-full flex-col">
      <div className="flex h-[68px] items-center justify-between px-5">
        <Logo to="/app" />
        <button
          type="button"
          className="rounded-md p-1.5 text-muted hover:bg-ink/[0.05] lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3">
        <p className="px-3 pb-2 pt-4 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">Workspace</p>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md border px-3 py-2.5 text-[13.5px] font-medium transition-colors',
                isActive
                  ? 'border-ink bg-ink text-paper shadow-card'
                  : 'border-transparent text-muted hover:bg-ink/[0.045] hover:text-ink',
              )
            }
          >
            <item.icon className="h-[17px] w-[17px]" aria-hidden />
            {item.label}
          </NavLink>
        ))}

        <div className="mt-7 rounded-lg border border-line bg-card p-4">
          <p className="font-serif text-[15px] font-medium leading-snug text-ink">Autonomous research</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            The agent plans, searches, reads, verifies and writes. You see every step as it happens.
          </p>
        </div>
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-600 font-serif text-sm font-medium text-paper">
            {initials(user?.name || '?')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-md p-2 text-faint transition hover:bg-ink/[0.05] hover:text-ink"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-paper lg:block">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/95 px-4 backdrop-blur lg:hidden">
        <Logo to="/app" />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-md p-2 text-ink-soft hover:bg-ink/[0.05]"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/40" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 animate-fade-in border-r border-line bg-paper">{sidebar}</div>
        </div>
      )}

      <div className="lg:pl-64">
        <Outlet />
      </div>
    </div>
  );
}
