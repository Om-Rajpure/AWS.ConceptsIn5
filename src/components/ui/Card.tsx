import * as React from 'react';
import { cn } from '@/lib/utils';

export type CardVariant = 'default' | 'warm' | 'featured' | 'dark' | 'subtle';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padded?: boolean;
  variant?: CardVariant;
}

const variantClasses: Record<CardVariant, string> = {
  default:
    'border-border-subtle bg-surface shadow-[0_2px_10px_rgba(32,32,32,0.03)]',
  warm:
    'border-[#E9A66B]/45 os7-warm-gradient shadow-[0_4px_18px_rgba(198,93,37,0.07)]',
  featured:
    'border-orange/35 bg-surface shadow-[0_6px_22px_rgba(198,93,37,0.08)] ring-1 ring-orange/10',
  dark:
    'border-white/10 os7-hero-dark text-white shadow-[0_8px_28px_rgba(32,32,32,0.16)]',
  subtle:
    'border-border-subtle/80 bg-canvas/85',
};

export function Card({
  className,
  interactive = false,
  padded = true,
  variant = 'default',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border transition-all duration-200',
        variantClasses[variant],
        padded && 'p-5 sm:p-6',
        interactive &&
          'hover:-translate-y-0.5 hover:border-orange/45 hover:shadow-[0_10px_24px_rgba(198,93,37,0.09)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mb-3 flex flex-col gap-1', className)} {...props} />;
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('font-heading text-lg font-bold text-navy', className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-ink-muted', className)} {...props} />;
}
