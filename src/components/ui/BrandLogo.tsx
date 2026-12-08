import Link from 'next/link';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  href?: string;
  inverted?: boolean;
  subtitle?: string;
  className?: string;
}

/**
 * Temporary ConceptsIn5 geometric mark + wordmark until official brand SVG assets are supplied.
 */
export function BrandLogo({
  href = '/',
  inverted = false,
  subtitle = 'AWS Learning Hub',
  className,
}: BrandLogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
          inverted
            ? 'border-white/20 bg-white/10 text-soft-orange'
            : 'border-cloud-blue/15 bg-navy text-white',
        )}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 15.5C4 12.7 6.2 10.5 9 10.5C9.4 7.7 11.8 5.5 14.7 5.5C17.9 5.5 20.5 8.1 20.5 11.3C20.5 11.7 20.4 12.1 20.3 12.5C21.3 13.1 22 14.2 22 15.5C22 17.4 20.4 19 18.5 19H7.5C5.6 19 4 17.4 4 15.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="13.5" r="2.2" fill="#C65D25" />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            'font-heading text-base font-bold tracking-tight',
            inverted ? 'text-white' : 'text-navy',
          )}
        >
          ConceptsIn5
        </span>
        <span
          className={cn(
            'text-[11px] font-medium',
            inverted ? 'text-white/75' : 'text-ink-muted',
          )}
        >
          {subtitle}
        </span>
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
    >
      {content}
    </Link>
  );
}
