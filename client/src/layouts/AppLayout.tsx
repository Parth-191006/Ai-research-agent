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
    <div className="flex h-full flex-col bg-[#151b29] text-[#fffdf9]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Logo to="/app" onDark />
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Workspace">
        <p className="px-3 pb-2 font-display text-[15px] italic text-[#f3d58b]">Workspace</p>
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium transition-colors',
                  isActive
                    ? 'bg-white/[0.09] text-[#fffdf9] before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3px] before:rounded-full before:bg-[#f3d58b]'
                    : 'text-white/65 hover:bg-white/[0.06] hover:text-[#fffdf9]',
                )
              }
            >
              <item.icon className="h-[18px] w-[18px]" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </div>

        <p className="mt-7 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-[13px] leading-relaxed text-white/65">
          Every stage is logged from real events. Every claim in a report links to the page it came from.
        </p>
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 px-1 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3d58b] text-[13px] font-semibold text-[#151923]">
            {initials(user?.name || '?')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium text-[#fffdf9]">{user?.name}</p>
            <p className="truncate text-[13px] text-white/55">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white/65 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/10 lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#151b29] px-4 lg:hidden">
        <Logo to="/app" onDark />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#151923]/50" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-white/10 bg-[#151b29] shadow-lift">{sidebar}</div>
        </div>
      )}

      <div className="lg:pl-64">
        <Outlet />
      </div>
    </div>
  );
}
