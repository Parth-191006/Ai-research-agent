import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'subtle';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap select-none';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-brand-500 to-electric text-white shadow-[0_8px_30px_-10px_rgba(117,97,255,0.7)] hover:brightness-110 hover:shadow-[0_10px_36px_-8px_rgba(117,97,255,0.8)] active:scale-[0.985]',
  secondary:
    'border border-white/10 bg-white/[0.05] text-slate-100 hover:bg-white/[0.09] hover:border-white/20 active:scale-[0.985]',
  outline:
    'border border-brand-400/40 bg-brand-500/5 text-brand-200 hover:bg-brand-500/15 hover:border-brand-400/70 active:scale-[0.985]',
  ghost: 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
  subtle: 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white',
  danger: 'bg-rose-500/90 text-white hover:bg-rose-500 active:scale-[0.985]',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-[0.95rem]',
  icon: 'h-9 w-9',
};

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string): string {
  return cn(base, variants[variant], sizes[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={buttonClasses(variant, size, className)} {...rest}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});
