import type { ReactNode } from 'react';
import { Logo } from './ui/Logo';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-paper text-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-line">
          <div className="mx-auto flex h-[4.5rem] w-full max-w-2xl items-center justify-between px-5 sm:px-8">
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
          <div className="mx-auto w-full max-w-2xl px-5 py-5 text-[13px] text-muted sm:px-8">
            © {new Date().getFullYear()} Vellum — Research that can be checked.
          </div>
        </footer>
      </div>

      <aside className="ink-panel relative hidden flex-col justify-between overflow-hidden p-12 text-[#fffdf9] lg:flex" aria-label="About Vellum">
        <Logo to="/" onDark />
        <div>
          <p className="font-display text-[17px] italic text-[#f3d58b]">Why Vellum</p>
          <p className="mt-3 max-w-md font-display text-[2.5rem] font-normal leading-[1.14] tracking-[-0.01em]">
            Every claim links to the page it came from.
          </p>
          <p className="mt-5 max-w-sm text-lg leading-relaxed text-white/70">
            Ask a hard question. Get a report that shows its sources, flags weak support and lets you check each step.
          </p>
        </div>

        <div className="max-w-sm rounded-2xl bg-[#fffdf9] p-5 text-ink shadow-lift">
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-[1.6rem] font-semibold leading-none text-brand-700">1</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-[13px] font-medium text-muted">Sample source panel</span>
          </div>
          <p className="mt-3 rounded-lg bg-highlight px-3.5 py-2.5 font-serif text-[16px] leading-relaxed text-ink">
            [Highlighted passage placeholder] Sample text that stands in for the passage behind a claim.
          </p>
        </div>
      </aside>
    </div>
  );
}
