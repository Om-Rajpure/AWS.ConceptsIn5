import * as React from 'react';
import Image from 'next/image';
import { AlertCircle, Lock, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { cn } from '@/lib/utils';

export type StateKind = 'empty' | 'error' | 'forbidden';

interface StateNoticeProps {
  kind: StateKind;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionSlot?: React.ReactNode;
  className?: string;
}

const iconMap: Record<Exclude<StateKind, 'empty'>, React.ComponentType<{ className?: string }>> = {
  error: AlertCircle,
  forbidden: Lock,
};

export function StateNotice({
  kind,
  title,
  description,
  actionLabel,
  onAction,
  actionSlot,
  className,
}: StateNoticeProps) {
  const Icon = kind === 'empty' ? null : iconMap[kind];
  const iconTone =
    kind === 'error'
      ? 'bg-error/10 text-error'
      : kind === 'forbidden'
        ? 'bg-warning/10 text-warning'
        : 'bg-orange/10 text-orange';

  return (
    <Card className={cn('text-center py-10 px-6', className)}>
      <div
        className={cn(
          'mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full',
          iconTone,
        )}
      >
        {Icon ? (
          <Icon className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Image
            src="/images/brand/logo-icon.png"
            alt=""
            aria-hidden="true"
            width={256}
            height={256}
            className="h-7 w-7 object-contain"
          />
        )}
      </div>
      <h3 className="font-heading text-lg font-bold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{description}</p>
      {(actionLabel && onAction) || actionSlot ? (
        <div className="mt-5 flex justify-center gap-3">
          {actionLabel && onAction && (
            <Button variant="outline" onClick={onAction}>
              {kind === 'error' && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              {actionLabel}
            </Button>
          )}
          {actionSlot}
        </div>
      ) : null}
    </Card>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-lg bg-border-subtle/80', className)}
    />
  );
}
