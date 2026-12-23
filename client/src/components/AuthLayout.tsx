import type { ReactNode } from 'react';
import { BookOpen, Globe2, ShieldCheck } from 'lucide-react';
import { Logo } from './ui/Logo';

const POINTS = [
  { icon: Globe2, title: 'Real web research', text: 'Searches and reads live pages and PDFs, then keeps the link for every finding.' },
  { icon: ShieldCheck, title: 'Claims get checked', text: 'Independent support, conflicts and bias are flagged before the report is written.' },
  { icon: BookOpen, title: 'Cited reports', text: 'Read, search, print, export to PDF or Markdown, and save the reports that matter.' },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen bg-canvas">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" aria-hidden />
      <div className="relative z-10 flex min-h-screen w-full">
        <div className="flex flex-1 flex-col px-6 py-8 sm:px-10">
          <Logo to="/" />
          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-md animate-fade-up">{children}</div>
          </div>
          <p className="text-xs text-slate-600">© {new Date().getFullYear()} Vellum</p>
        </div>

        <div className="relative hidden w-[46%] overflow-hidden border-l border-white/[0.06] bg-surface/40 lg:flex lg:flex-col lg:justify-between lg:p-12">
          <div className="pointer-events-none absolute -right-24 top-1/4 h-[420px] w-[420px] rounded-full bg-brand-600/20 blur-[110px]" aria-hidden />
          <div className="relative">
            <p className="eyebrow">Autonomous research workspace</p>
            <p className="mt-5 max-w-md font-serif text-[2.1rem] font-medium leading-[1.2] tracking-tight text-white">
              Research you can check, not just read.
            </p>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-400">
              Vellum plans, searches, reads, verifies and writes. Every step is logged, every claim is linked to a real source, and nothing is
              invented to fill space.
            </p>
          </div>

          <ul className="relative space-y-5">
            {POINTS.map((point) => (
              <li key={point.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-400/25 bg-brand-500/10 text-brand-200">
                  <point.icon className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-100">{point.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
