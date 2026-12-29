import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const tones: Record<BadgeTone, string> = {
  neutral: 'border-line bg-paper text-muted',
  brand: 'border-brand-500/30 bg-brand-50 text-brand-700',
  success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600',
  warning: 'border-amber-400/35 bg-amber-400/10 text-amber-600',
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
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-medium leading-5',
        tones[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
