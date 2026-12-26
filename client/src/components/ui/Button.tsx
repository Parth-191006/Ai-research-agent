import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'paper' | 'onDark';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const base =
  'inline-flex items-center justify-center gap-2 rounded-[3px] font-semibold tracking-[-0.005em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap select-none';

const variants: Record<ButtonVariant, string> = {
  primary:
    'border border-ink bg-brand-500 text-paper shadow-[3px_3px_0_0_#14130F] hover:bg-brand-600 hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_0_#14130F] active:translate-x-0 active:translate-y-0 active:shadow-[1px_1px_0_0_#14130F]',
  secondary: 'border border-ink/25 bg-card text-ink hover:border-ink hover:bg-raised active:translate-y-px',
  ghost: 'text-muted hover:bg-ink/[0.06] hover:text-ink',
  danger: 'border border-ink bg-rose-500 text-paper shadow-[3px_3px_0_0_#14130F] hover:bg-rose-600 active:translate-x-0 active:translate-y-0 active:shadow-[1px_1px_0_0_#14130F]',
  paper: 'border border-paper bg-paper text-ink hover:border-brand-500 hover:bg-brand-500 hover:text-paper active:translate-y-px',
  onDark: 'border border-white/30 bg-transparent text-paper hover:border-white hover:bg-white/10 hover:text-white active:translate-y-px',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-[13.5px]',
  lg: 'h-12 px-6 text-[15px]',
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
