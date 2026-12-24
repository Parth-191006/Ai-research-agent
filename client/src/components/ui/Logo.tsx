import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Logo({ compact = false, to = '/', className }: { compact?: boolean; to?: string; className?: string }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)} aria-label="Vellum home">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-ink transition group-hover:bg-brand-700">
        <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="#F4F0E6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 6l7 13 7-13" />
        </svg>
      </span>
      {!compact && (
        <span className="font-serif text-[23px] font-medium leading-none tracking-[-0.01em] text-ink">
          Vellum<span className="text-brand-500">.</span>
        </span>
      )}
    </Link>
  );
}
