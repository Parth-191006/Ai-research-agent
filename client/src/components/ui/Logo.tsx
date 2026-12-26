import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Logo({
  to = '/',
  className,
  inverted = false,
}: {
  to?: string;
  className?: string;
  inverted?: boolean;
}) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)} aria-label="Vellum home">
      <span className={cn('relative flex h-8 w-8 items-center justify-center', inverted ? 'bg-paper text-ink' : 'bg-ink text-paper')}>
        <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 6l7 13 7-13" />
        </svg>
        <span className="absolute -bottom-1 -right-1 h-2 w-2 bg-brand-500 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" aria-hidden />
      </span>
      <span className={cn('font-display text-[24px] font-semibold leading-none tracking-[-0.02em]', inverted ? 'text-paper' : 'text-ink')}>
        Vellum<span className="text-brand-500">.</span>
      </span>
    </Link>
  );
}
