'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HorizontalScrollRowProps {
  children: React.ReactNode;
  ariaLabel: string;
  className?: string;
  contentClassName?: string;
  showArrows?: boolean;
  fadeFromClass?: string;
  scrollStepPx?: number;
}

/**
 * Reusable single-row horizontal scroll container with:
 * - Touch swipe & trackpad scrolling isolated via overscroll-x-contain
 * - Mouse-wheel vertical->horizontal translation when overflowing horizontally
 * - Visually hidden scrollbars (.no-scrollbar)
 * - Left/right overflow fade affordances and desktop arrow buttons
 */
export function HorizontalScrollRow({
  children,
  ariaLabel,
  className,
  contentClassName,
  showArrows = true,
  fadeFromClass = 'from-canvas',
  scrollStepPx = 300,
}: HorizontalScrollRowProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const syncScrollIndicators = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const left = el.scrollLeft;
    setCanScrollLeft(left > 4);
    setCanScrollRight(maxScroll - left > 4);
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const rafId = window.requestAnimationFrame(syncScrollIndicators);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        syncScrollIndicators();
      });
      ro.observe(el);
    }

    window.addEventListener('resize', syncScrollIndicators);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncScrollIndicators);
    };
  }, [syncScrollIndicators, children]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollWidth <= el.clientWidth + 2) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
      el.scrollLeft += e.deltaY;
    }
  };

  const scrollByDirection = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * scrollStepPx, behavior: 'smooth' });
  };

  return (
    <div
      className={cn('relative min-w-0 max-w-full group', className)}
      data-horizontal-scroll-region="true"
    >
      <div
        ref={scrollRef}
        role="region"
        aria-label={ariaLabel}
        onScroll={syncScrollIndicators}
        onWheel={handleWheel}
        className={cn(
          'flex w-full min-w-0 flex-nowrap items-stretch gap-3 overflow-x-auto scroll-smooth overscroll-x-contain no-scrollbar touch-pan-x pb-1',
          contentClassName,
        )}
      >
        {children}
      </div>

      {/* Left overflow indicator & desktop arrow */}
      {canScrollLeft && (
        <div
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 flex items-center bg-gradient-to-r to-transparent pr-5',
            fadeFromClass,
          )}
        >
          {showArrows && (
            <button
              type="button"
              aria-label={`Scroll ${ariaLabel} left`}
              onClick={() => scrollByDirection(-1)}
              className="pointer-events-auto hidden md:inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface/95 text-navy shadow-sm transition-colors hover:border-orange hover:text-orange cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Right overflow indicator & desktop arrow */}
      {canScrollRight && (
        <div
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 flex items-center justify-end bg-gradient-to-l to-transparent pl-5',
            fadeFromClass,
          )}
        >
          {showArrows && (
            <button
              type="button"
              aria-label={`Scroll ${ariaLabel} right`}
              onClick={() => scrollByDirection(1)}
              className="pointer-events-auto hidden md:inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface/95 text-navy shadow-sm transition-colors hover:border-orange hover:text-orange cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
