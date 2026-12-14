'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  'aria-labelledby'?: string;
}

/**
 * Lightweight scroll-reveal wrapper that stays visible on SSR/reduced-motion
 * and immediately reveals any section at or above the viewport (including anchor jumps).
 */
export function RevealSection({
  children,
  className,
  id,
  'aria-labelledby': ariaLabelledBy,
}: RevealSectionProps) {
  const ref = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      return;
    }

    const reveal = () => {
      el.classList.remove('translate-y-4', 'opacity-0');
      el.classList.add('translate-y-0', 'opacity-100');
    };

    el.classList.add('translate-y-4', 'opacity-0');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            reveal();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' },
    );

    observer.observe(el);
    return () => {
      reveal();
      observer.disconnect();
    };
  }, []);

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        'transition-all duration-400 ease-out will-change-transform',
        className,
      )}
    >
      {children}
    </section>
  );
}
