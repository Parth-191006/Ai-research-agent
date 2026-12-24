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
    <div className="flex min-h-screen bg-paper">
      <div className="flex min-h-screen w-full">
        <div className="flex flex-1 flex-col px-6 py-8 sm:px-10">
          <Logo to="/" />
          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-md animate-fade-up">{children}</div>
          </div>
          <p className="text-xs text-faint">© {new Date().getFullYear()} Vellum</p>
        </div>

        <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-brand-700 p-12 text-paper lg:flex">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-200">Autonomous research workspace</p>
            <p className="mt-6 max-w-md font-serif text-[2.5rem] font-normal leading-[1.12] tracking-[-0.015em] text-paper">
              Research you can check, not just read.
            </p>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-brand-100/85">
              Vellum plans, searches, reads, verifies and writes. Every step is logged, every claim is linked to a real source, and nothing is
              invented to fill space.
            </p>
          </div>

          <ul className="divide-y divide-brand-500/40 border-y border-brand-500/40">
            {POINTS.map((point) => (
              <li key={point.title} className="flex gap-4 py-5">
                <point.icon className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand-200" aria-hidden />
                <div>
                  <p className="font-serif text-[17px] font-medium text-paper">{point.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-brand-100/75">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
