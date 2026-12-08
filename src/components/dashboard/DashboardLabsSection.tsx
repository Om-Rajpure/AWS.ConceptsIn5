'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, FlaskConical } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { GuidedLabSummary, LabAttemptProgressDto } from '@/modules/labs/labs.types';

export interface DashboardLabsSummary {
  totalLabsCount: number;
  completedLabsCount: number;
  inProgressLabsCount: number;
  resumeLab: LabAttemptProgressDto | null;
  recommendedNextLab: GuidedLabSummary | null;
}

export function DashboardLabsSection({
  labsProgress,
}: {
  labsProgress: DashboardLabsSummary | null;
}) {
  if (!labsProgress) return null;

  const { totalLabsCount, completedLabsCount, resumeLab, recommendedNextLab } = labsProgress;

  return (
    <Card className="border-cloud-blue/25 bg-surface space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-cloud-blue" aria-hidden="true" />
          <h3 className="font-heading text-base font-bold text-navy">Guided Hands-On Labs</h3>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="navy">
            {completedLabsCount} / {totalLabsCount} Completed
          </Badge>
          <Link href="/labs" className="text-xs font-semibold text-cloud-blue hover:underline">
            All Labs &rarr;
          </Link>
        </div>
      </div>

      <ProgressBar
        label="Hands-on lab completion"
        value={completedLabsCount}
        max={Math.max(1, totalLabsCount)}
        showValue
      />

      {resumeLab && resumeLab.status === 'in_progress' ? (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-orange/30 bg-canvas p-3.5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange">
              Resume Unfinished Lab
            </p>
            <p className="mt-0.5 text-sm font-semibold text-navy">{resumeLab.labTitle}</p>
            <p className="text-xs text-ink-muted">
              Step {resumeLab.currentStepNumber} of {resumeLab.totalSteps} &bull;{' '}
              {resumeLab.completedStepNumbers.length} step(s) done
            </p>
          </div>
          <Link
            href={`/labs/${resumeLab.labSlug}`}
            className={buttonClasses({ variant: 'primary', size: 'sm', className: 'shrink-0' })}
          >
            Resume Lab
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : recommendedNextLab ? (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-cloud-blue">
              Recommended Hands-On Lab
            </p>
            <p className="mt-0.5 text-sm font-semibold text-navy">{recommendedNextLab.title}</p>
            <p className="text-xs text-ink-muted">
              {recommendedNextLab.estimatedMinutes} min &bull; {recommendedNextLab.difficulty}
            </p>
          </div>
          <Link
            href={`/labs/${recommendedNextLab.slug}`}
            className={buttonClasses({ variant: 'outline', size: 'sm', className: 'shrink-0' })}
          >
            Start Lab
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          All available guided labs completed!
        </p>
      )}
    </Card>
  );
}
