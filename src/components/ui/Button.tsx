import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-orange text-white hover:bg-orange-hover border border-transparent shadow-[0_8px_20px_rgba(198,93,37,0.22)] hover:shadow-[0_10px_24px_rgba(169,75,28,0.28)]',
  secondary:
    'bg-navy text-white hover:bg-cloud-blue border border-transparent shadow-xs',
  outline:
    'bg-surface text-navy border border-border-subtle hover:bg-canvas hover:border-orange/40',
  ghost:
    'bg-transparent text-ink hover:bg-navy/5 border border-transparent',
  destructive:
    'bg-error text-white hover:bg-error/90 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 py-1.5 text-sm',
  md: 'min-h-[44px] px-4.5 py-2 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-sm sm:text-base',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-[10px] font-heading font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:pointer-events-none disabled:opacity-50',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={buttonClasses({ variant, size, className })}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
