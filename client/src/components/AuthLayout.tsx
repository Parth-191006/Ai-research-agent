import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Logo } from './ui/Logo';

const POINTS = ['Reads pages and PDFs', 'Flags weak or conflicting claims', 'Every claim links to its source'];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-paper text-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex min-h-screen flex-col">
        <header>
          <div className="mx-auto flex h-[4.5rem] w-full max-w-2xl items-center justify-between px-5 sm:px-8">
            <Logo to="/" />
            <span className="rounded-full border border-line bg-card px-3 py-1 text-[13px] font-medium text-muted">Cited research reports</span>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="card p-6 sm:p-8">{children}</div>
          </div>
        </main>

        <footer>
          <div className="mx-auto w-full max-w-2xl px-5 py-5 text-[13px] text-muted sm:px-8">
            © {new Date().getFullYear()} Vellum — Research that can be checked.
          </div>
        </footer>
      </div>

      <aside className="ink-panel relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex" aria-label="About Vellum">
        <Logo to="/" onDark />
        <div>
          <p className="font-serif text-[19px] italic leading-none text-highlight">Why Vellum</p>
          <p className="mt-4 max-w-md font-display text-[2.75rem] font-bold leading-[1.04] tracking-[-0.03em]">
            Every claim links to the page it came from.
          </p>
          <ul className="mt-7 space-y-2.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-base text-white/80">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-highlight text-ink">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="max-w-sm rounded-2xl bg-white p-5 text-ink shadow-lift">
          <div className="flex items-center justify-between gap-3">
            <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-brand-600 px-2 font-display text-[15px] font-bold leading-none text-white">1</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-[13px] font-medium text-muted">Sample source panel</span>
          </div>
          <p className="mt-3 rounded-xl bg-highlight px-3.5 py-3 font-serif text-[16px] leading-relaxed text-ink">
            [Highlighted passage placeholder] Sample text that stands in for the passage behind a claim.
          </p>
        </div>
      </aside>
    </div>
  );
}
