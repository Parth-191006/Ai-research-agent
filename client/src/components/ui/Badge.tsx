import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const tones: Record<BadgeTone, string> = {
  neutral: 'border-line-strong bg-transparent text-muted',
  brand: 'border-brand-500/25 bg-brand-500/[0.08] text-brand-700',
  success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600',
  warning: 'border-amber-400/30 bg-amber-400/10 text-amber-600',
  danger: 'border-rose-500/30 bg-rose-500/10 text-rose-500',
  info: 'border-sky-400/30 bg-sky-400/10 text-sky-500',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = 'neutral', className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase leading-5 tracking-[0.06em]',
        tones[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
