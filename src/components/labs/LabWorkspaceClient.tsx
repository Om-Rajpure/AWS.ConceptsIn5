'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  HelpCircle,
  ShieldAlert,
  Terminal,
  Trash2,
} from 'lucide-react';
import { DiagramRenderer } from '@/components/diagrams/DiagramRenderer';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type {
  GuidedLab,
  LabAttemptProgressDto,
  LabCommandExample,
} from '@/modules/labs/labs.types';
import { cn } from '@/lib/utils';

function CommandCopyBlock({ cmd }: { cmd: LabCommandExample }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cmd.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted environments
    }
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-4 space-y-3">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-navy">
            <Terminal className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
            {cmd.label}
          </p>
          <Badge tone="neutral" className="uppercase">
            {cmd.language}
          </Badge>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          <strong className="text-navy">What this command does:</strong>{' '}
          {cmd.explanationBeforeCommand}
        </p>
      </div>

      <div className="relative overflow-hidden rounded-lg bg-navy text-white">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-white/70">
          <span>Copyable Command (Run only in your own AWS account)</span>
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={`Copy command: ${cmd.label}`}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
        <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-white">
          <code>{cmd.command}</code>
        </pre>
      </div>

      <div className="rounded-lg border border-border-subtle bg-canvas p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Illustrative Output Example
        </p>
        <pre className="mt-1.5 overflow-x-auto font-mono text-xs text-ink">
          <code>{cmd.illustrativeOutput}</code>
        </pre>
        <p className="mt-1.5 text-[11px] italic text-ink-muted">{cmd.outputDisclaimer}</p>
      </div>
    </div>
  );
}

export function LabWorkspaceClient({ lab }: { lab: GuidedLab }) {
  const [activeStepIndex, setActiveStepIndex] = React.useState(0);
  const [completedSteps, setCompletedSteps] = React.useState<number[]>([]);
  const [checkedCleanup, setCheckedCleanup] = React.useState<string[]>([]);
  const [labStatus, setLabStatus] = React.useState<'not_started' | 'in_progress' | 'completed'>(
    'not_started',
  );
  const [saving, setSaving] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  // Load persisted progress for resume support
  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/v1/me/labs/${lab.slug}/progress`, {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as { data?: LabAttemptProgressDto };
        const p = json.data;
        if (p && !cancelled) {
          setCompletedSteps(p.completedStepNumbers ?? []);
          setCheckedCleanup(p.checkedCleanupIds ?? []);
          setLabStatus(p.status ?? 'not_started');
          const stepIdx = Math.max(0, Math.min(lab.steps.length - 1, (p.currentStepNumber || 1) - 1));
          setActiveStepIndex(stepIdx);
        }
      } catch {
        // Graceful fallback
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lab.slug, lab.steps.length]);

  const syncProgress = async (payload: {
    currentStepNumber?: number;
    toggleStepNumber?: number;
    stepCompleted?: boolean;
    toggleCleanupId?: string;
    cleanupChecked?: boolean;
    markLabCompleted?: boolean;
  }) => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/v1/me/labs/${lab.slug}/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        data?: LabAttemptProgressDto;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setErrorMessage(json.error?.message ?? 'Could not save lab progress right now.');
        return null;
      }
      setCompletedSteps(json.data.completedStepNumbers);
      setCheckedCleanup(json.data.checkedCleanupIds);
      setLabStatus(json.data.status);
      return json.data;
    } catch {
      setErrorMessage('Network error while saving lab progress.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSelectStep = (idx: number) => {
    setActiveStepIndex(idx);
    const stepNum = lab.steps[idx]?.stepNumber ?? 1;
    void syncProgress({ currentStepNumber: stepNum });
  };

  const handleToggleStepComplete = async (stepNum: number) => {
    const currentlyDone = completedSteps.includes(stepNum);
    const updated = await syncProgress({
      currentStepNumber: stepNum,
      toggleStepNumber: stepNum,
      stepCompleted: !currentlyDone,
    });
    if (updated) {
      setStatusMessage(
        !currentlyDone ? `Step ${stepNum} marked complete.` : `Step ${stepNum} marked incomplete.`,
      );
    }
  };

  const handleToggleCleanup = async (cleanupId: string) => {
    const currentlyChecked = checkedCleanup.includes(cleanupId);
    await syncProgress({
      toggleCleanupId: cleanupId,
      cleanupChecked: !currentlyChecked,
    });
  };

  const handleFinishLab = async () => {
    const nextDone = labStatus !== 'completed';
    const updated = await syncProgress({ markLabCompleted: nextDone });
    if (updated) {
      setStatusMessage(
        updated.status === 'completed'
          ? 'Lab completed and cleanup verified!'
          : 'Lab reopened as in progress.',
      );
    }
  };

  const activeStep = lab.steps[activeStepIndex];
  if (!activeStep) return null;

  const isStepDone = completedSteps.includes(activeStep.stepNumber);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Breadcrumb & Header */}
      <div className="border-b border-border-subtle pb-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Link href="/labs" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All Guided Labs
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="navy" className="capitalize">
              {lab.difficulty}
            </Badge>
            <Badge tone="neutral">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {lab.estimatedMinutes} min
            </Badge>
            {labStatus === 'completed' && (
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Lab Completed
              </Badge>
            )}
            {lab.verificationStatus === 'draft_pending_lab_test' ? (
              <Badge tone="warning">Draft — Pending Practical Lab Verification</Badge>
            ) : (
              <Badge tone="neutral">Docs Verified — Pending Practical Lab Check</Badge>
            )}
          </div>
        </div>

        <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
          {lab.title}
        </h1>
        <p className="mt-2 text-sm text-ink-muted sm:text-base">{lab.summary}</p>
        <p className="mt-2 text-xs text-ink-muted">
          <strong>Editorial Verification Note:</strong> {lab.verificationNote}
        </p>

        <div className="mt-4 max-w-lg">
          <ProgressBar
            label={`${completedSteps.length} of ${lab.steps.length} steps marked complete`}
            value={completedSteps.length}
            max={lab.steps.length}
            showValue
          />
        </div>
      </div>

      {/* MANDATORY AWS COST & SAFETY NOTICE (ALWAYS SHOWN BEFORE EXECUTION) */}
      <Callout
        variant={lab.costWarning.hasPotentialCharges ? 'warning' : 'info'}
        title="Mandatory AWS Cost, Free Tier & Safety Notice — Read Before Starting"
      >
        <div className="space-y-2 text-xs sm:text-sm">
          <p>
            <strong className="text-navy">Potential Charges:</strong>{' '}
            {lab.costWarning.potentialChargesSummary}
          </p>
          {lab.costWarning.chargeableResources.length > 0 && (
            <div>
              <strong className="text-navy">Resources That Can Incur Charges:</strong>
              <ul className="mt-1 list-disc pl-5 space-y-0.5">
                {lab.costWarning.chargeableResources.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          )}
          <p>
            <strong className="text-navy">Free Tier / Free Plan Check:</strong>{' '}
            {lab.costWarning.freeTierEligibility}
          </p>
          <p>
            <strong className="text-navy">Region &amp; Duration:</strong>{' '}
            {lab.costWarning.regionConsiderations} &bull; {lab.costWarning.durationAndDrivers}
          </p>
          <p>
            <strong className="text-navy">Cleanup Guarantee:</strong>{' '}
            {lab.costWarning.cleanupGuaranteeNote}
          </p>
          <div className="pt-1">
            <strong className="text-navy">Safety Rules:</strong>
            <ul className="mt-1 list-disc pl-5 space-y-0.5">
              {lab.safetyRules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>
      </Callout>

      {/* Lab Overview Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Learning Objectives
          </h2>
          <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-ink">
            {lab.learningObjectives.map((obj, idx) => (
              <li key={idx}>{obj}</li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Prerequisites &amp; Concept Link
          </h2>
          <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-ink">
            {lab.prerequisites.map((pre, idx) => (
              <li key={idx}>{pre}</li>
            ))}
          </ul>
          <Link
            href={`/concepts/${lab.relatedConceptSlug}`}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-orange hover:underline"
          >
            Review Concept Lesson <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Card>

        <Card>
          <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Required Services &amp; Resources
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lab.awsServices.map((svc) => (
              <Badge key={svc} tone="navy">
                {svc}
              </Badge>
            ))}
          </div>
          <ul className="mt-2.5 list-disc pl-4 space-y-1 text-xs text-ink-muted">
            {lab.requiredResources.map((res, idx) => (
              <li key={idx}>{res}</li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Original Interactive Architecture Diagram */}
      <DiagramRenderer
        diagramId={lab.diagramId}
        title={lab.diagramTitle}
        caption={lab.diagramCaption}
      />

      {/* Step Navigator */}
      <section aria-labelledby="lab-steps-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="lab-steps-heading" className="font-heading text-lg font-bold text-navy">
            Step-by-Step Guided Instructions
          </h2>
          <a
            href="#cleanup-checklist"
            className="inline-flex items-center gap-1 text-xs font-semibold text-orange hover:underline"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Jump to Cleanup Checklist
          </a>
        </div>

        <nav aria-label="Lab steps" className="flex flex-wrap gap-2">
          {lab.steps.map((s, idx) => {
            const done = completedSteps.includes(s.stepNumber);
            const isActive = idx === activeStepIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectStep(idx)}
                aria-current={isActive ? 'step' : undefined}
                className={cn(
                  'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-heading font-semibold transition-colors cursor-pointer',
                  isActive
                    ? 'border-orange bg-orange/10 text-navy'
                    : done
                      ? 'border-success/40 bg-success/8 text-success'
                      : 'border-border-subtle bg-surface text-ink-muted hover:text-navy',
                )}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span>
                  Step {s.stepNumber}: {s.title.split(':')[0]}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Active Step Instructor Card */}
        <Card className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
            <div>
              <span className="text-xs font-heading font-bold uppercase tracking-wider text-orange">
                Step {activeStep.stepNumber} of {lab.steps.length}
              </span>
              <h3 className="mt-1 font-heading text-xl font-bold text-navy">{activeStep.title}</h3>
            </div>
            <Badge tone={isStepDone ? 'success' : 'neutral'}>
              {isStepDone ? 'Step Complete' : 'In Progress'}
            </Badge>
          </div>

          {activeStep.warningNote && (
            <Callout variant="error" title="Safety & Destructive Action Caution">
              <p>{activeStep.warningNote}</p>
            </Callout>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                1. What to Do
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{activeStep.whatToDo}</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                2. Where to Do It
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-cloud-blue">
                {activeStep.whereToDoIt}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-cloud-blue/20 bg-cloud-blue/5 p-4">
            <p className="text-xs font-heading font-bold uppercase tracking-wider text-cloud-blue">
              3. Why This Matters
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">{activeStep.whyItMatters}</p>
          </div>

          {activeStep.commands.length > 0 && (
            <div className="space-y-4">
              {activeStep.commands.map((cmd) => (
                <CommandCopyBlock key={cmd.id} cmd={cmd} />
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-success/25 bg-success/5 p-4">
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-success">
                4. How to Verify
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{activeStep.howToVerify}</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                Expected Outcome
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">
                {activeStep.expectedOutcome}
              </p>
            </div>
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs font-medium text-error">
              {errorMessage}
            </p>
          )}
          {statusMessage && (
            <p role="status" className="text-xs font-medium text-success">
              {statusMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
            <Button
              variant="outline"
              disabled={activeStepIndex === 0}
              onClick={() => handleSelectStep(activeStepIndex - 1)}
            >
              Previous Step
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={isStepDone ? 'secondary' : 'primary'}
                loading={saving}
                onClick={() => void handleToggleStepComplete(activeStep.stepNumber)}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {isStepDone ? 'Step Completed' : 'Mark Step Complete'}
              </Button>

              {activeStepIndex < lab.steps.length - 1 && (
                <Button
                  variant="outline"
                  onClick={() => handleSelectStep(activeStepIndex + 1)}
                >
                  Next Step
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        </Card>
      </section>

      {/* Troubleshooting & Common Mistakes */}
      {lab.troubleshooting.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-cloud-blue" aria-hidden="true" />
            <h2 className="font-heading text-base font-bold text-navy">
              Troubleshooting &amp; Common Mistakes
            </h2>
          </div>
          <div className="space-y-3">
            {lab.troubleshooting.map((item, idx) => (
              <div key={idx} className="rounded-lg border border-border-subtle bg-canvas p-3.5 text-sm">
                <p className="font-semibold text-navy">{item.symptom}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  <strong>Likely Cause:</strong> {item.cause}
                </p>
                <p className="mt-1 text-xs text-ink">
                  <strong>Fix:</strong> {item.resolution}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Mandatory Cleanup & Completion Checklist */}
      <Card id="cleanup-checklist" className="border-orange/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-orange" aria-hidden="true" />
            <h2 className="font-heading text-lg font-bold text-navy">
              Mandatory Resource Cleanup &amp; Completion Checklist
            </h2>
          </div>
          <Badge tone={labStatus === 'completed' ? 'success' : 'warning'}>
            {checkedCleanup.length} / {lab.cleanupChecklist.length} Verified
          </Badge>
        </div>

        <p className="text-xs text-ink-muted">
          Confirm every critical cleanup item inside your own AWS Console before marking this lab
          complete so idle EBS snapshots, load balancers, IPv4 addresses, or Auto Scaling loops do
          not generate unexpected charges.
        </p>

        <div className="space-y-2.5">
          {lab.cleanupChecklist.map((item) => {
            const isChecked = checkedCleanup.includes(item.id);
            return (
              <label
                key={item.id}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors',
                  isChecked
                    ? 'border-success/45 bg-success/6'
                    : 'border-border-subtle bg-canvas hover:border-cloud-blue/30',
                )}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={saving}
                  onChange={() => void handleToggleCleanup(item.id)}
                  className="mt-1 h-4 w-4 accent-orange"
                />
                <span className="flex-1">
                  <span className="font-semibold text-navy">{item.label}</span>
                  {item.isCritical && (
                    <Badge tone="error" className="ml-2">
                      Critical
                    </Badge>
                  )}
                  <span className="mt-1 block text-xs text-ink-muted">
                    Verify: {item.verificationHint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <Link
            href={`/practice?concept=${lab.relatedConceptSlug}`}
            className={buttonClasses({ variant: 'outline', size: 'sm' })}
          >
            Practise Related Questions
          </Link>
          <Button
            variant={labStatus === 'completed' ? 'secondary' : 'primary'}
            loading={saving}
            onClick={() => void handleFinishLab()}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {labStatus === 'completed'
              ? 'Lab Marked Complete'
              : 'Confirm Cleanup & Mark Lab Complete'}
          </Button>
        </div>
      </Card>

      {/* Official AWS References */}
      {lab.officialReferences.length > 0 && (
        <Card className="p-4">
          <h2 className="font-heading text-sm font-bold text-navy">Official AWS Documentation</h2>
          <ul className="mt-2.5 space-y-2 text-xs text-ink-muted">
            {lab.officialReferences.map((ref, idx) => (
              <li key={idx} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-navy">{ref.label}</span> — {ref.note}
                </div>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 font-semibold text-orange hover:underline shrink-0"
                >
                  AWS Docs <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-muted">
            <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" aria-hidden="true" />
            AWS Console UI labels, Free Tier plans, and service pricing can evolve; always confirm
            against the official links above.
          </p>
        </Card>
      )}
    </div>
  );
}
