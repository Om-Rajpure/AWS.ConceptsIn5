'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FlaskConical,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';
import {
  catalogDomains,
  catalogPaths,
  catalogTopics,
} from '@/modules/learning/editorial-catalog';
import type {
  GuidedLabSummary,
  LabAttemptProgressDto,
  LabDifficulty,
} from '@/modules/labs/labs.types';

export function LabsDiscoveryClient() {
  const searchParams = useSearchParams();
  const [pathFilter, setPathFilter] = React.useState(searchParams.get('path') ?? 'all');
  const [domainFilter, setDomainFilter] = React.useState(searchParams.get('domain') ?? 'all');
  const [topicFilter, setTopicFilter] = React.useState(searchParams.get('topic') ?? 'all');
  const [serviceFilter, setServiceFilter] = React.useState(searchParams.get('service') ?? 'all');
  const [difficultyFilter, setDifficultyFilter] = React.useState<'all' | LabDifficulty>('all');
  const [searchQuery, setSearchQuery] = React.useState(searchParams.get('q') ?? '');

  const [labs, setLabs] = React.useState<GuidedLabSummary[] | null>(null);
  const [availableServices, setAvailableServices] = React.useState<string[]>([]);
  const [attemptsBySlug, setAttemptsBySlug] = React.useState<Map<string, LabAttemptProgressDto>>(
    new Map(),
  );
  const [resumeLab, setResumeLab] = React.useState<LabAttemptProgressDto | null>(null);
  const [completedCount, setCompletedCount] = React.useState(0);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    const qs = new URLSearchParams();
    if (pathFilter !== 'all') qs.set('pathSlug', pathFilter);
    if (domainFilter !== 'all') qs.set('domainSlug', domainFilter);
    if (topicFilter !== 'all') qs.set('topicSlug', topicFilter);
    if (serviceFilter !== 'all') qs.set('service', serviceFilter);
    if (difficultyFilter !== 'all') qs.set('difficulty', difficultyFilter);
    if (searchQuery.trim()) qs.set('q', searchQuery.trim());

    const [labsRes, meLabsRes] = await Promise.all([
      fetch(`/api/v1/labs?${qs.toString()}`, { cache: 'no-store' }),
      fetch('/api/v1/me/labs', { credentials: 'same-origin', cache: 'no-store' }),
    ]);

    if (!labsRes.ok) {
      throw new Error('Could not load guided labs.');
    }

    const labsJson = (await labsRes.json()) as {
      data?: { items?: GuidedLabSummary[]; availableServices?: string[] };
    };
    const meJson = meLabsRes.ok
      ? ((await meLabsRes.json()) as {
          data?: {
            completedLabsCount?: number;
            resumeLab?: LabAttemptProgressDto | null;
            attempts?: LabAttemptProgressDto[];
          };
        })
      : null;

    return {
      items: labsJson.data?.items ?? [],
      services: labsJson.data?.availableServices ?? [],
      completedLabsCount: meJson?.data?.completedLabsCount ?? 0,
      resumeLab: meJson?.data?.resumeLab ?? null,
      attempts: meJson?.data?.attempts ?? [],
    };
  }, [pathFilter, domainFilter, topicFilter, serviceFilter, difficultyFilter, searchQuery]);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await loadData();
        if (!cancelled) {
          setLabs(res.items);
          setAvailableServices(res.services);
          setCompletedCount(res.completedLabsCount);
          setResumeLab(res.resumeLab);
          setAttemptsBySlug(new Map(res.attempts.map((a) => [a.labSlug, a])));
          setLoadError(null);
        }
      } catch {
        if (!cancelled) {
          setLoadError('Unable to load guided labs right now.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const clearFilters = () => {
    setPathFilter('all');
    setDomainFilter('all');
    setTopicFilter('all');
    setServiceFilter('all');
    setDifficultyFilter('all');
    setSearchQuery('');
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <StateNotice
          kind="error"
          title="Could not load Guided Labs"
          description={loadError}
          actionLabel="Retry"
          onAction={() => {
            setLoadError(null);
            void loadData()
              .then((res) => {
                setLabs(res.items);
                setAvailableServices(res.services);
              })
              .catch(() => setLoadError('Unable to load guided labs right now.'));
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Guided Hands-On AWS Labs
            </h1>
            <Badge tone="orange">10 CLF-C02 Starter Labs</Badge>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
            Step-by-step console &amp; CloudShell walkthroughs explaining what to do, why it matters,
            how to verify, and how to clean up safely.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone="navy">{completedCount} Completed</Badge>
        </div>
      </div>

      <Callout variant="warning" title="Important AWS Cost & Account Safety Policy">
        <p>
          ConceptsIn5 never connects to your AWS account or creates resources automatically. You run
          steps directly inside your own AWS Console/CloudShell. Every lab below displays exact
          chargeable resources, Free Tier/Free Plan notes, least-privilege cautions, and mandatory
          cleanup verification steps.
        </p>
      </Callout>

      {resumeLab && resumeLab.status === 'in_progress' && (
        <Card className="border-orange/35 bg-surface">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex-1">
              <Badge tone="orange">Resume In-Progress Lab</Badge>
              <h2 className="mt-2 font-heading text-lg font-bold text-navy">{resumeLab.labTitle}</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Step {resumeLab.currentStepNumber} of {resumeLab.totalSteps} &bull;{' '}
                {resumeLab.completedStepNumbers.length} step(s) completed
              </p>
              <div className="mt-3 max-w-md">
                <ProgressBar
                  label="Lab step progress"
                  value={resumeLab.completedStepNumbers.length}
                  max={resumeLab.totalSteps}
                  showValue
                />
              </div>
            </div>
            <Link
              href={`/labs/${resumeLab.labSlug}`}
              className={buttonClasses({ variant: 'primary', size: 'md', className: 'shrink-0' })}
            >
              Resume Lab
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      )}

      {/* Filter Bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search labs (IAM, EC2, EBS, ALB...)"
              aria-label="Search guided AWS labs"
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-canvas pl-9 pr-3 text-sm text-ink"
            />
          </div>

          <select
            aria-label="Filter by certification path"
            value={pathFilter}
            onChange={(e) => setPathFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
          >
            <option value="all">All Certification Paths</option>
            {catalogPaths.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title} ({p.certificationCode})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by CLF-C02 domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
          >
            <option value="all">All CLF-C02 Domains</option>
            {catalogDomains.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            aria-label="Filter by topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
          >
            <option value="all">All Topics</option>
            {catalogTopics.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by AWS service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
          >
            <option value="all">All AWS Services</option>
            {availableServices.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'all' | LabDifficulty)}
            className="min-h-[44px] rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </Card>

      {/* Lab Cards */}
      {!labs ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonBlock className="h-52" />
          <SkeletonBlock className="h-52" />
        </div>
      ) : labs.length === 0 ? (
        <StateNotice
          kind="empty"
          title="No guided labs match these filters"
          description="Try clearing your search or selecting AWS Cloud Practitioner (CLF-C02) to view all 10 starter labs."
          actionLabel="Reset Filters"
          onAction={clearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {labs.map((lab) => {
            const attempt = attemptsBySlug.get(lab.slug);
            const isCompleted = attempt?.status === 'completed';
            const isInProgress = attempt?.status === 'in_progress';

            return (
              <Card key={lab.id} interactive className="flex flex-col justify-between p-5">
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone="navy" className="capitalize">
                      {lab.difficulty}
                    </Badge>
                    <Badge tone="neutral">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {lab.estimatedMinutes} min &bull; {lab.stepCount} steps
                    </Badge>
                    {lab.hasPotentialCharges ? (
                      <Badge tone="warning">
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        Billable Resources Notice
                      </Badge>
                    ) : (
                      <Badge tone="success">No Extra Compute Charges</Badge>
                    )}
                    {lab.verificationStatus === 'draft_pending_lab_test' ? (
                      <Badge tone="warning">Draft — Pending Practical Test</Badge>
                    ) : (
                      <Badge tone="neutral">Verified Ref — Pending Lab Test</Badge>
                    )}
                  </div>

                  <h2 className="font-heading text-lg font-bold text-navy">{lab.title}</h2>
                  <p className="mt-1.5 text-sm text-ink-muted">{lab.summary}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {lab.awsServices.map((svc) => (
                      <span
                        key={svc}
                        className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] font-medium text-navy"
                      >
                        {svc}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
                  <div className="text-xs font-semibold">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Completed
                      </span>
                    ) : isInProgress ? (
                      <span className="inline-flex items-center gap-1 text-orange">
                        <FlaskConical className="h-4 w-4" aria-hidden="true" />
                        In Progress (Step {attempt.currentStepNumber}/{lab.stepCount})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        {lab.sourceLectures}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/labs/${lab.slug}`}
                    className={buttonClasses({
                      variant: isInProgress ? 'primary' : 'outline',
                      size: 'sm',
                    })}
                  >
                    {isCompleted ? 'Review Lab' : isInProgress ? 'Resume Lab' : 'Open Lab'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={clearFilters}>
          Reset All Filters
        </Button>
      </div>
    </div>
  );
}
