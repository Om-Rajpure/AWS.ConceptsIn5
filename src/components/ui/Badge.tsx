import * as React from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  FileEdit,
  Archive,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type BadgeTone =
  | 'neutral'
  | 'navy'
  | 'orange'
  | 'success'
  | 'warning'
  | 'error'
  | 'upcoming';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'border-border-subtle bg-canvas text-ink-muted',
  navy: 'border-cloud-blue/20 bg-cloud-blue/5 text-cloud-blue',
  orange: 'border-orange/25 bg-orange/10 text-orange',
  success: 'border-success/25 bg-success/10 text-success',
  warning: 'border-warning/25 bg-warning/10 text-warning',
  error: 'border-error/25 bg-error/10 text-error',
  upcoming: 'border-dashed border-border-subtle bg-canvas text-ink-muted',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export type LearningStatus = 'not_started' | 'in_progress' | 'completed';
export type EditorialStatus =
  | 'draft'
  | 'in_review'
  | 'approved'
  | 'published'
  | 'retired'
  | 'changes_requested'
  | 'rejected'
  | 'superseded';

export function LearningStatusBadge({ status }: { status: LearningStatus }) {
  switch (status) {
    case 'completed':
      return (
        <Badge tone="success">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Completed
        </Badge>
      );
    case 'in_progress':
      return (
        <Badge tone="orange">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          In progress
        </Badge>
      );
    default:
      return (
        <Badge tone="neutral">
          <Circle className="h-3.5 w-3.5" aria-hidden="true" />
          Not started
        </Badge>
      );
  }
}

export function EditorialStatusBadge({ status }: { status: EditorialStatus }) {
  switch (status) {
    case 'published':
      return (
        <Badge tone="success">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Published
        </Badge>
      );
    case 'in_review':
      return (
        <Badge tone="navy">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          In review
        </Badge>
      );
    case 'approved':
      return (
        <Badge tone="success">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Approved
        </Badge>
      );
    case 'changes_requested':
      return (
        <Badge tone="warning">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          Changes requested
        </Badge>
      );
    case 'retired':
      return (
        <Badge tone="neutral">
          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
          Retired
        </Badge>
      );
    case 'superseded':
      return (
        <Badge tone="neutral">
          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
          Superseded
        </Badge>
      );
    case 'rejected':
      return (
        <Badge tone="error">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          Rejected
        </Badge>
      );
    default:
      return (
        <Badge tone="warning">
          <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
          Draft
        </Badge>
      );
  }
}
