import type { ReactNode } from 'react';
import { Logo } from './ui/Logo';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Logo to="/" />
          <span className="text-[13px] text-muted">Cited research reports</span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="card p-6 sm:p-8">{children}</div>
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-5 text-[13px] text-muted sm:px-8">
          © {new Date().getFullYear()} Vellum — Research that can be checked.
        </div>
      </footer>
    </div>
  );
}
