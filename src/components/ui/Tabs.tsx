'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TabOption<T extends string> {
  id: T;
  label: string;
  description?: string;
}

interface SegmentedControlProps<T extends string> {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain no-scrollbar scroll-smooth rounded-xl border border-border-subtle bg-canvas p-1 touch-pan-x',
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              'shrink-0 whitespace-nowrap min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-heading font-semibold transition-colors cursor-pointer',
              selected
                ? 'bg-surface text-navy border border-border-subtle shadow-2xs'
                : 'text-ink-muted hover:text-navy border border-transparent',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
