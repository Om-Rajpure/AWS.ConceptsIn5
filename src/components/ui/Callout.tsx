import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  OctagonAlert,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type CalloutVariant = 'info' | 'success' | 'warning' | 'error' | 'exam-tip' | 'analogy';

interface CalloutConfig {
  label: string;
  container: string;
  titleColor: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const configs: Record<CalloutVariant, CalloutConfig> = {
  info: {
    label: 'Note',
    container: 'border-cloud-blue/20 bg-cloud-blue/5',
    titleColor: 'text-cloud-blue',
    Icon: Info,
  },
  success: {
    label: 'Verified',
    container: 'border-success/25 bg-success/5',
    titleColor: 'text-success',
    Icon: CheckCircle2,
  },
  warning: {
    label: 'Cost & Safety Caution',
    container: 'border-warning/30 bg-warning/5',
    titleColor: 'text-warning',
    Icon: AlertTriangle,
  },
  error: {
    label: 'Important Warning',
    container: 'border-error/30 bg-error/5',
    titleColor: 'text-error',
    Icon: OctagonAlert,
  },
  'exam-tip': {
    label: 'CLF-C02 Exam Tip',
    container: 'border-orange/30 bg-orange/5',
    titleColor: 'text-orange',
    Icon: Lightbulb,
  },
  analogy: {
    label: 'Real-World Analogy',
    container: 'border-soft-orange/60 bg-soft-orange/15',
    titleColor: 'text-navy',
    Icon: Sparkles,
  },
};

export interface CalloutProps {
  variant?: CalloutVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Callout({
  variant = 'info',
  title,
  children,
  className,
}: CalloutProps) {
  const { label, container, titleColor, Icon } = configs[variant];

  return (
    <aside
      className={cn('rounded-xl border p-4 text-sm leading-relaxed', container, className)}
      aria-label={title ?? label}
    >
      <div className={cn('mb-1.5 flex items-center gap-2 font-heading font-bold', titleColor)}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{title ?? label}</span>
      </div>
      <div className="text-ink">{children}</div>
    </aside>
  );
}
