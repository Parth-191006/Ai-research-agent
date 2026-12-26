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
    <div className="panel-dark relative flex h-full flex-col overflow-hidden text-paper">
      <div className="relative flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Logo to="/app" inverted />
        <button
          type="button"
          className="rounded-[2px] p-1.5 text-paper/60 hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="relative mt-2 flex-1 overflow-y-auto px-3 py-4">
        <p className="px-2 pb-3 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-paper/40">Index</p>
        <div className="space-y-1">
          {NAV_ITEMS.map((item, i) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 border-l-2 px-3 py-2.5 text-[13.5px] font-medium transition-colors',
                  isActive
                    ? 'border-brand-500 bg-paper text-ink'
                    : 'border-transparent text-paper/65 hover:border-white/30 hover:bg-white/[0.06] hover:text-paper',
                )
              }
            >
              <span className="font-mono text-[10px] tracking-[0.08em] opacity-55">{String(i + 1).padStart(2, '0')}</span>
              <item.icon className="h-[16px] w-[16px]" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="mt-8 border border-white/15 p-4">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-brand-300">The method</p>
          <p className="mt-2 text-[12.5px] leading-relaxed text-paper/60">
            Plans, searches, reads, verifies and writes. Eleven logged stages, zero simulated steps.
          </p>
          <div className="mt-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/45">
            <span className="h-1.5 w-1.5 bg-brand-500" aria-hidden /> Live evidence
            <span className="h-1.5 w-1.5 bg-electric" aria-hidden /> Cited report
          </div>
        </div>
      </nav>

      <div className="relative border-t border-white/10 p-3">
        <div className="flex items-center gap-3 px-1 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-brand-500 font-display text-[15px] font-semibold text-paper">
            {initials(user?.name || '?')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-paper">{user?.name}</p>
            <p className="truncate font-mono text-[10.5px] text-paper/50">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-[2px] p-2 text-paper/55 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-ink lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/15 bg-paper/95 px-4 backdrop-blur-xl lg:hidden">
        <Logo to="/app" />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-[2px] p-2 text-ink-soft hover:bg-ink/[0.06]"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 animate-fade-up overflow-hidden border-r border-ink">{sidebar}</div>
        </div>
      )}

      <div className="lg:pl-64">
        <Outlet />
      </div>
    </div>
  );
}
