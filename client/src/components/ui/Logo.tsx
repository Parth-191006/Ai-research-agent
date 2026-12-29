import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Logo({ to = '/', className }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={cn('inline-flex min-h-10 items-center gap-2.5 rounded-lg py-1', className)} aria-label="Vellum home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-white">
        <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 6l7 13 7-13" />
        </svg>
      </span>
      <span className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink">Vellum</span>
    </Link>
  );
}
