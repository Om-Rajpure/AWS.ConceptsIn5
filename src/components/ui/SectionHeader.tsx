import { cn } from '@/lib/utils';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  inverted?: boolean;
  align?: 'left' | 'center';
  className?: string;
  titleId?: string;
}

/**
 * Editorial section header matching ConceptsIn5 / OS7 typography and orange rule rhythm.
 */
export function SectionHeader({
  eyebrow,
  title,
  description,
  inverted = false,
  align = 'left',
  className,
  titleId,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl',
        className,
      )}
    >
      <div
        className={cn(
          'inline-flex items-center gap-3',
          align === 'center' && 'justify-center',
        )}
      >
        <span
          aria-hidden="true"
          className="h-[2px] w-6 rounded-full bg-orange"
        />
        <span
          className={cn(
            'font-mono text-[11px] font-semibold uppercase tracking-[0.16em]',
            inverted ? 'text-soft-orange' : 'text-ink-muted',
          )}
        >
          {eyebrow}
        </span>
      </div>
      <h2
        id={titleId}
        className={cn(
          'mt-3 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[2.25rem] lg:leading-[1.14]',
          inverted ? 'text-white' : 'text-navy',
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            'mt-3 text-base leading-relaxed sm:text-[17px]',
            inverted ? 'text-white/75' : 'text-ink-muted',
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
