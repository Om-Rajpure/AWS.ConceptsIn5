import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export type BrandLogoVariant = 'full' | 'monochrome' | 'icon';
export type BrandLogoSize = 'sm' | 'md' | 'lg';

interface BrandLogoProps {
  href?: string;
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  inverted?: boolean;
  subtitle?: string;
  eager?: boolean;
  className?: string;
}

const fullSizeClasses: Record<BrandLogoSize, string> = {
  sm: 'h-7 w-auto',
  md: 'h-8 w-auto sm:h-9',
  lg: 'h-10 w-auto sm:h-11',
};

const iconSizeClasses: Record<BrandLogoSize, string> = {
  sm: 'h-6 w-6',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

const variantAssets: Record<
  BrandLogoVariant,
  { src: string; width: number; height: number; alt: string }
> = {
  full: {
    src: '/images/brand/logo-full-color.png',
    width: 747,
    height: 163,
    alt: 'ConceptsIn5 AWS Learning Hub',
  },
  monochrome: {
    src: '/images/brand/logo-monochrome.png',
    width: 720,
    height: 153,
    alt: 'ConceptsIn5 AWS Learning Hub',
  },
  icon: {
    src: '/images/brand/logo-icon.png',
    width: 256,
    height: 256,
    alt: 'ConceptsIn5 AWS cloud mark',
  },
};

/**
 * Official ConceptsIn5 AWS Learning Hub brand logo using extracted high-DPI PNG assets.
 */
export function BrandLogo({
  href = '/',
  variant = 'full',
  size = 'md',
  inverted = false,
  subtitle,
  eager = false,
  className,
}: BrandLogoProps) {
  const asset = variantAssets[variant];
  const imgClassName = cn(
    'shrink-0 object-contain select-none',
    variant === 'icon' ? iconSizeClasses[size] : fullSizeClasses[size],
  );

  const imageNode = (
    <Image
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      loading={eager ? 'eager' : undefined}
      className={imgClassName}
    />
  );

  const showCustomSubtitle = Boolean(subtitle && subtitle !== 'AWS Learning Hub');

  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {inverted ? (
        <span className="inline-flex items-center rounded-lg bg-surface px-2.5 py-1 shadow-xs">
          {imageNode}
        </span>
      ) : (
        imageNode
      )}
      {showCustomSubtitle && (
        <span
          className={cn(
            'hidden sm:inline-block border-l pl-2.5 text-xs font-heading font-semibold tracking-wide',
            inverted ? 'border-white/20 text-white/85' : 'border-border-subtle text-ink-muted',
          )}
        >
          {subtitle}
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label={showCustomSubtitle ? `ConceptsIn5 ${subtitle}` : 'ConceptsIn5 AWS Learning Hub home'}
      className="inline-flex shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
    >
      {content}
    </Link>
  );
}

/**
 * Compact standalone monochrome cloud mark sized for search inputs (20-24px).
 */
export function BrandSearchIcon({ className }: { className?: string }) {
  return (
    <Image
      src="/images/brand/logo-monochrome-icon.png"
      alt=""
      aria-hidden="true"
      width={213}
      height={153}
      className={cn(
        'pointer-events-none absolute left-3 top-1/2 h-[18px] w-auto -translate-y-1/2 select-none object-contain opacity-80 sm:h-5',
        className,
      )}
    />
  );
}

/**
 * Subtle branded loading header used in route-level loading skeletons.
 */
export function BrandedLoadingIndicator({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm font-heading font-semibold text-ink-muted">
      <Image
        src="/images/brand/logo-icon.png"
        alt="ConceptsIn5"
        width={256}
        height={256}
        className="h-6 w-6 animate-pulse object-contain"
      />
      <span>{label}</span>
    </div>
  );
}
