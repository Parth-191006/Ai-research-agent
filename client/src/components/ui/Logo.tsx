import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Logo({ to = '/', className, onDark = false }: { to?: string; className?: string; onDark?: boolean }) {
  return (
    <Link to={to} className={cn('inline-flex min-h-10 items-center gap-2.5 rounded-lg py-1', className)} aria-label="Vellum home">
      <span
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg',
          onDark ? 'bg-[#f3d58b] text-[#151923]' : 'bg-ink text-[#fffdf9]',
        )}
      >
        <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 6l7 13 7-13" />
        </svg>
      </span>
      <span className={cn('font-display text-[25px] font-semibold leading-none tracking-[-0.01em]', onDark ? 'text-[#fffdf9]' : 'text-ink')}>
        Vellum
      </span>
    </Link>
  );
}
