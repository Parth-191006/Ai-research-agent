import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Logo({ to = '/', className, onDark = false }: { to?: string; className?: string; onDark?: boolean }) {
  return (
    <Link to={to} className={cn('inline-flex min-h-10 items-center gap-2.5 rounded-lg py-1', className)} aria-label="Vellum home">
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:-rotate-6',
          onDark ? 'bg-highlight text-ink' : 'bg-ink text-highlight',
        )}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 6l7 13 7-13" />
        </svg>
      </span>
      <span className={cn('font-display text-[25px] font-bold leading-none tracking-[-0.035em]', onDark ? 'text-white' : 'text-ink')}>
        Vellum
      </span>
    </Link>
  );
}
