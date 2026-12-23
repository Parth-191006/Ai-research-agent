import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Logo({ compact = false, to = '/', className }: { compact?: boolean; to?: string; className?: string }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)} aria-label="Vellum home">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-electric shadow-[0_6px_20px_-6px_rgba(117,97,255,0.85)] transition group-hover:brightness-110">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 6l7 13 7-13" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[17px] font-semibold tracking-tight text-white">
          Vellum<span className="text-brand-400">.</span>
        </span>
      )}
    </Link>
  );
}
