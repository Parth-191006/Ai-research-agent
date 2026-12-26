import type { ReactNode } from 'react';
import { Logo } from './ui/Logo';

const POINTS = [
  { no: '01', title: 'Real web research', text: 'Searches and reads live pages and PDFs, then keeps the link for every finding.' },
  { no: '02', title: 'Claims get checked', text: 'Independent support, conflicts and bias are flagged before the report is written.' },
  { no: '03', title: 'Cited reports', text: 'Read, search, print, export to PDF or Markdown, and save the reports that matter.' },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-paper">
      <div className="flex min-h-screen w-full">
        <div className="flex flex-1 flex-col px-6 py-8 sm:px-10">
          <div className="flex items-center justify-between">
            <Logo to="/" />
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-faint sm:block">Research journal</span>
          </div>
          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-md animate-fade-up">{children}</div>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">© {new Date().getFullYear()} Vellum — Research that can be checked</p>
        </div>

        <div className="panel-dark relative hidden w-[46%] flex-col justify-between overflow-hidden border-l border-ink p-12 text-paper lg:flex">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.12]" aria-hidden />
          <div className="pointer-events-none absolute -right-16 top-24 h-64 w-64 border border-white/10" aria-hidden />
          <div className="pointer-events-none absolute -right-2 top-36 h-40 w-40 border border-brand-400/40" aria-hidden />

          <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em]">
            <span className="flex items-center gap-2.5 text-brand-300">
              <span className="h-2 w-2 bg-brand-500" aria-hidden /> Autonomous research desk
            </span>
            <span className="text-paper/40">No. 01</span>
          </div>

          <div className="relative">
            <p className="max-w-md font-display text-[3rem] font-semibold leading-[0.98] tracking-[-0.025em] text-paper">
              Research you can check,
              <br />
              <span className="text-brand-400">not just read.</span>
            </p>
            <p className="mt-6 max-w-md border-l-2 border-brand-500 pl-4 text-[15px] leading-relaxed text-paper/70">
              Vellum plans, searches, reads, verifies and writes. Every step is logged, every claim is linked to a real source, and nothing is invented to
              fill space.
            </p>
          </div>

          <ul className="relative border-t border-white/15">
            {POINTS.map((point) => (
              <li key={point.no} className="grid grid-cols-[44px_1fr] gap-4 border-b border-white/15 py-4">
                <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-brand-300">{point.no}</span>
                <div>
                  <p className="font-display text-[19px] font-semibold leading-snug text-paper">{point.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-paper/60">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
