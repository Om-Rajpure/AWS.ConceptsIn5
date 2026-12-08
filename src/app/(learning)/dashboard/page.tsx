'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, BookOpen, Compass, Target } from 'lucide-react';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import {
  DashboardLabsSection,
  type DashboardLabsSummary,
} from '@/components/dashboard/DashboardLabsSection';
import { DashboardPracticeSection } from '@/components/dashboard/DashboardPracticeSection';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';
import { SegmentedControl } from '@/components/ui/Tabs';
import { useLocalLearningState } from '@/lib/learning-state';
import { allCatalogConcepts } from '@/modules/learning/editorial-catalog';
import type { PracticeAnalyticsDto } from '@/modules/practice/practice.types';

type DashboardPreviewMode = 'empty' | 'returning';

interface ServerDashboardSummary {
  resumeItem: {
    concept_id: string;
    status: string;
    last_viewed_at: string | null;
    concepts?: { id: string; slug: string; title: string; category: string | null } | null;
  } | null;
  nextRecommendedConcept: {
    id: string;
    slug: string;
    title: string;
    category: string | null;
    short_description: string;
  } | null;
  summary: {
    completedConceptsCount: number;
    totalPublishedConceptsCount: number;
    bookmarksCount: number;
    submittedSessionsCount: number;
    questionsAttemptedCount: number;
    accuracyPercent: number | null;
  };
}

export default function LearnerDashboardPage() {
  const { status: authStatus, user } = useSessionStatus();
  const [previewMode, setPreviewMode] = React.useState<DashboardPreviewMode>('returning');
  const learningState = useLocalLearningState();

  const [serverSummary, setServerSummary] = React.useState<ServerDashboardSummary | null>(null);
  const [practiceAnalytics, setPracticeAnalytics] = React.useState<PracticeAnalyticsDto | null>(null);
  const [labsProgress, setLabsProgress] = React.useState<DashboardLabsSummary | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const fetchSummaryFromServer = React.useCallback(async () => {
    const [response, practiceRes, labsRes] = await Promise.all([
      fetch('/api/v1/me/dashboard', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      }),
      fetch('/api/v1/practice/analytics', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      }),
      fetch('/api/v1/me/labs', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      }),
    ]);
    if (!response.ok) {
      throw new Error('Could not load dashboard summary.');
    }
    const json = (await response.json()) as { data?: ServerDashboardSummary };
    const pJson = practiceRes.ok
      ? ((await practiceRes.json()) as { data?: PracticeAnalyticsDto })
      : null;
    const lJson = labsRes.ok
      ? ((await labsRes.json()) as { data?: DashboardLabsSummary })
      : null;
    return {
      summary: json.data ?? null,
      analytics: pJson?.data ?? null,
      labs: lJson?.data ?? null,
    };
  }, []);

  const retryLoadDashboard = React.useCallback(async () => {
    setServerError(null);
    setServerSummary(null);
    try {
      const { summary, analytics, labs } = await fetchSummaryFromServer();
      setServerSummary(summary);
      setPracticeAnalytics(analytics);
      setLabsProgress(labs);
    } catch {
      setServerError('Could not load your synced dashboard right now. Please try again.');
    }
  }, [fetchSummaryFromServer]);

  React.useEffect(() => {
    if (authStatus === 'loading') return;

    let cancelled = false;
    if (authStatus === 'authenticated') {
      void (async () => {
        try {
          const { summary, analytics, labs } = await fetchSummaryFromServer();
          if (!cancelled) {
            setServerSummary(summary);
            setPracticeAnalytics(analytics);
            setLabsProgress(labs);
            setServerError(null);
          }
        } catch {
          if (!cancelled) {
            setServerError('Could not load your synced dashboard right now. Please try again.');
          }
        }
      })();
    } else {
      void (async () => {
        try {
          const [pRes, lRes] = await Promise.all([
            fetch('/api/v1/practice/analytics', {
              method: 'GET',
              credentials: 'same-origin',
              cache: 'no-store',
            }),
            fetch('/api/v1/me/labs', {
              method: 'GET',
              credentials: 'same-origin',
              cache: 'no-store',
            }),
          ]);
          if (pRes.ok && !cancelled) {
            const pJson = (await pRes.json()) as { data?: PracticeAnalyticsDto };
            setPracticeAnalytics(pJson.data ?? null);
          }
          if (lRes.ok && !cancelled) {
            const lJson = (await lRes.json()) as { data?: DashboardLabsSummary };
            setLabsProgress(lJson.data ?? null);
          }
        } catch {
          // Ignore non-critical preview analytics errors
        }
      })();
    }

    return () => {
      cancelled = true;
    };
  }, [authStatus, fetchSummaryFromServer]);

  if (authStatus === 'loading' || (authStatus === 'authenticated' && !serverSummary && !serverError)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <SkeletonBlock className="h-12 w-72" />
        <SkeletonBlock className="h-44 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      </div>
    );
  }

  if (authStatus === 'authenticated' && serverError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <StateNotice
          kind="error"
          title="Unable to load your dashboard"
          description={serverError}
          actionLabel="Retry"
          onAction={() => void retryLoadDashboard()}
        />
      </div>
    );
  }

  // Authenticated server-backed view (never mixes stale localStorage over server state)
  if (authStatus === 'authenticated' && serverSummary) {
    const { resumeItem, nextRecommendedConcept, summary } = serverSummary;
    const isEmpty = summary.completedConceptsCount === 0 && !resumeItem;
    const greetingName = user?.displayName || user?.email?.split('@')[0] || 'Learner';
    const totalCount =
      summary.totalPublishedConceptsCount > 0
        ? summary.totalPublishedConceptsCount
        : allCatalogConcepts.filter((c) => c.readiness === 'reviewed_ready').length;

    const resumeSlug = resumeItem?.concepts?.slug ?? 'traditional-vs-cloud-and-virtualization';
    const resumeTitle =
      resumeItem?.concepts?.title ?? 'Traditional Computing, Virtualization & Hypervisors';

    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
                {isEmpty
                  ? `Welcome, ${greetingName}`
                  : `Good to see you again, ${greetingName}`}
              </h1>
              <Badge tone="success">Account Sync Active</Badge>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              {isEmpty
                ? 'Start with the beginner-friendly CLF-C02 path. Your progress saves automatically to your account.'
                : 'Your saved progress, resume point, and recommended next lesson are synced across devices.'}
            </p>
          </div>
          <Link href="/profile" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Account Profile
          </Link>
        </div>

        {isEmpty ? (
          <div className="space-y-6">
            <Card className="border-cloud-blue/25 bg-surface">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <Badge tone="orange">Recommended First Path</Badge>
                  <h2 className="mt-3 font-heading text-xl font-bold text-navy sm:text-2xl">
                    AWS Certified Cloud Practitioner (CLF-C02)
                  </h2>
                  <p className="mt-2 text-sm text-ink-muted">
                    Build foundational understanding across Cloud Concepts, Security &amp; Compliance,
                    Core Services, and AWS Pricing.
                  </p>
                </div>
                <Link
                  href="/learn/aws-cloud-practitioner-clf-c02"
                  className={buttonClasses({ variant: 'primary', size: 'lg' })}
                >
                  Start Learning
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Card interactive>
                <BookOpen className="h-5 w-5 text-cloud-blue" aria-hidden="true" />
                <h3 className="mt-3 font-heading text-base font-bold text-navy">
                  {nextRecommendedConcept?.title ?? 'Start Lecture 1–2 Lesson'}
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  {nextRecommendedConcept?.short_description ??
                    'Traditional vs Cloud Computing, Virtualization & Hypervisors.'}
                </p>
                <Link
                  href={`/concepts/${nextRecommendedConcept?.slug ?? 'traditional-vs-cloud-and-virtualization'}`}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-heading font-semibold text-orange"
                >
                  Open lesson <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Card>

              <Card interactive>
                <Target className="h-5 w-5 text-orange" aria-hidden="true" />
                <h3 className="mt-3 font-heading text-base font-bold text-navy">
                  Try a Practice Question
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  Test the MCQ &amp; MSQ practice interface with detailed feedback.
                </p>
                <Link
                  href="/practice/clf-c02-shell-demo"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-heading font-semibold text-orange"
                >
                  Start practice demo <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Card>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <Card className="border-orange/30 bg-surface">
              <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                <div className="flex-1">
                  <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
                    Continue Learning
                  </p>
                  <h2 className="mt-1 font-heading text-xl font-bold text-navy">{resumeTitle}</h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Resume from your most recently viewed concept
                  </p>
                  <div className="mt-4 max-w-md">
                    <ProgressBar
                      label={`Concepts completed (${summary.completedConceptsCount} of ${totalCount})`}
                      value={summary.completedConceptsCount}
                      max={totalCount}
                      showValue
                    />
                  </div>
                </div>
                <Link
                  href={`/concepts/${resumeSlug}`}
                  className={buttonClasses({ variant: 'primary', size: 'lg', className: 'shrink-0' })}
                >
                  Resume Learning
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card>
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                  Concepts Completed
                </p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                  {summary.completedConceptsCount} / {totalCount}
                </p>
                <p className="mt-1 text-xs text-ink-muted">Saved to your account</p>
              </Card>
              <Card>
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                  Questions Attempted
                </p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                  {practiceAnalytics && practiceAnalytics.questionsAttemptedCount > 0
                    ? practiceAnalytics.questionsAttemptedCount
                    : summary.questionsAttemptedCount > 0
                      ? summary.questionsAttemptedCount
                      : '—'}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {practiceAnalytics && practiceAnalytics.questionsAttemptedCount > 0
                    ? `${practiceAnalytics.correctCount} correct • ${practiceAnalytics.incorrectCount} incorrect`
                    : summary.submittedSessionsCount > 0
                      ? `Across ${summary.submittedSessionsCount} submitted practice session(s)`
                      : 'Attempt practice questions to track attempts'}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                  Practice Accuracy
                </p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                  {practiceAnalytics?.overallAccuracyPercent !== null &&
                  practiceAnalytics?.overallAccuracyPercent !== undefined
                    ? `${practiceAnalytics.overallAccuracyPercent}%`
                    : summary.accuracyPercent !== null
                      ? `${summary.accuracyPercent}%`
                      : 'Insufficient data'}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Shown after at least 5 submitted questions
                </p>
              </Card>
            </div>

            <DashboardPracticeSection analytics={practiceAnalytics} />
            <DashboardLabsSection labsProgress={labsProgress} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {nextRecommendedConcept && (
                <Card>
                  <div className="flex items-center justify-between">
                    <p className="font-heading text-xs font-bold uppercase tracking-wider text-cloud-blue">
                      Next Recommended Concept
                    </p>
                    <Compass className="h-4 w-4 text-cloud-blue" aria-hidden="true" />
                  </div>
                  <h3 className="mt-2 font-heading text-lg font-bold text-navy">
                    {nextRecommendedConcept.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {nextRecommendedConcept.short_description}
                  </p>
                  <Link
                    href={`/concepts/${nextRecommendedConcept.slug}`}
                    className={buttonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
                  >
                    Open Concept
                  </Link>
                </Card>
              )}

              <Card>
                <div className="flex items-center justify-between">
                  <p className="font-heading text-xs font-bold uppercase tracking-wider text-cloud-blue">
                    Saved &amp; Revision Queue
                  </p>
                  <Bookmark className="h-4 w-4 text-orange" aria-hidden="true" />
                </div>
                <h3 className="mt-2 font-heading text-lg font-bold text-navy">
                  {summary.bookmarksCount} Saved Item{summary.bookmarksCount === 1 ? '' : 's'}
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  Revisit bookmarked lessons or switch to Revise for Exams mode before practice.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href="/bookmarks"
                    className={buttonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    View Saved Items
                  </Link>
                  <Link
                    href="/practice"
                    className={buttonClasses({ variant: 'ghost', size: 'sm' })}
                  >
                    Open Practice Arena
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Graceful unconfigured / local browser preview fallback
  const completedCount = learningState.completedSlugs.length;
  const matchedLast = learningState.lastVisitedSlug
    ? allCatalogConcepts.find((c) => c.slug === learningState.lastVisitedSlug)
    : undefined;
  const lastVisitedSlug = matchedLast?.slug ?? 'traditional-vs-cloud-and-virtualization';
  const lastVisitedTitle =
    matchedLast?.title ?? 'Traditional Computing, Virtualization & Hypervisors';
  const reviewedTotal = allCatalogConcepts.filter((c) => c.readiness === 'reviewed_ready').length;
  const nextConcept =
    allCatalogConcepts.find(
      (c) => c.readiness === 'reviewed_ready' && c.slug !== lastVisitedSlug,
    ) ?? allCatalogConcepts[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              {previewMode === 'returning'
                ? 'Good to see you again'
                : 'Welcome to your AWS learning space'}
            </h1>
            <Badge tone="navy">Local Preview Mode</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            {previewMode === 'returning'
              ? 'Showing local browser progress. Sign in when Supabase is configured to sync across devices.'
              : 'Start with the beginner-friendly CLF-C02 path. Your progress appears here as you learn.'}
          </p>
        </div>

        <SegmentedControl
          ariaLabel="Preview dashboard state"
          value={previewMode}
          onChange={setPreviewMode}
          options={[
            { id: 'returning', label: 'Returning State' },
            { id: 'empty', label: 'First-Time Empty State' },
          ]}
        />
      </div>

      {previewMode === 'empty' ? (
        <div className="space-y-6">
          <Card className="border-cloud-blue/25 bg-surface">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <Badge tone="orange">Recommended First Path</Badge>
                <h2 className="mt-3 font-heading text-xl font-bold text-navy sm:text-2xl">
                  AWS Certified Cloud Practitioner (CLF-C02)
                </h2>
                <p className="mt-2 text-sm text-ink-muted">
                  Build foundational understanding across Cloud Concepts, Security &amp; Compliance,
                  Core Services, and AWS Pricing.
                </p>
              </div>
              <Link
                href="/learn/aws-cloud-practitioner-clf-c02"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                Start Learning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card interactive>
              <BookOpen className="h-5 w-5 text-cloud-blue" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-base font-bold text-navy">
                Start Lecture 1–2 Lesson
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Traditional vs Cloud Computing, Virtualization &amp; Hypervisors.
              </p>
              <Link
                href="/concepts/traditional-vs-cloud-and-virtualization"
                className="mt-4 inline-flex items-center gap-1 text-sm font-heading font-semibold text-orange"
              >
                Open lesson <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>

            <Card interactive>
              <Target className="h-5 w-5 text-orange" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-base font-bold text-navy">
                Try a Practice Question
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Test the MCQ &amp; MSQ practice interface with detailed feedback.
              </p>
              <Link
                href="/practice/clf-c02-shell-demo"
                className="mt-4 inline-flex items-center gap-1 text-sm font-heading font-semibold text-orange"
              >
                Start practice demo <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <Card className="border-orange/30 bg-surface">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div className="flex-1">
                <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
                  Continue Learning
                </p>
                <h2 className="mt-1 font-heading text-xl font-bold text-navy">
                  {lastVisitedTitle}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  CLF-C02 Pathway &bull; Resume from your most recent lesson
                </p>
                <div className="mt-4 max-w-md">
                  <ProgressBar
                    label={`Reviewed starter lessons completed (${completedCount} of ${reviewedTotal})`}
                    value={completedCount}
                    max={reviewedTotal}
                    showValue
                  />
                </div>
              </div>
              <Link
                href={`/concepts/${lastVisitedSlug}`}
                className={buttonClasses({ variant: 'primary', size: 'lg', className: 'shrink-0' })}
              >
                Resume Learning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                Concepts Completed
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {completedCount} / {reviewedTotal}
              </p>
              <p className="mt-1 text-xs text-ink-muted">Stored locally in preview mode</p>
            </Card>
            <Card>
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                Questions Attempted
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {practiceAnalytics && practiceAnalytics.questionsAttemptedCount > 0
                  ? practiceAnalytics.questionsAttemptedCount
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {practiceAnalytics && practiceAnalytics.questionsAttemptedCount > 0
                  ? `${practiceAnalytics.correctCount} correct • ${practiceAnalytics.incorrectCount} incorrect`
                  : 'Launch a session in Practice Arena to record attempts'}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                Practice Accuracy
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {practiceAnalytics?.overallAccuracyPercent !== null &&
                practiceAnalytics?.overallAccuracyPercent !== undefined
                  ? `${practiceAnalytics.overallAccuracyPercent}%`
                  : 'Insufficient data'}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Shown after at least 5 graded questions
              </p>
            </Card>
          </div>

          <DashboardPracticeSection analytics={practiceAnalytics} />
          <DashboardLabsSection labsProgress={labsProgress} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {nextConcept && (
              <Card>
                <div className="flex items-center justify-between">
                  <p className="font-heading text-xs font-bold uppercase tracking-wider text-cloud-blue">
                    Next Recommended Concept
                  </p>
                  <Compass className="h-4 w-4 text-cloud-blue" aria-hidden="true" />
                </div>
                <h3 className="mt-2 font-heading text-lg font-bold text-navy">
                  {nextConcept.title}
                </h3>
                <p className="mt-1 text-sm text-ink-muted">{nextConcept.shortDescription}</p>
                <Link
                  href={`/concepts/${nextConcept.slug}`}
                  className={buttonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
                >
                  Open Concept
                </Link>
              </Card>
            )}

            <Card>
              <div className="flex items-center justify-between">
                <p className="font-heading text-xs font-bold uppercase tracking-wider text-cloud-blue">
                  Saved &amp; Revision Queue
                </p>
                <Bookmark className="h-4 w-4 text-orange" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-heading text-lg font-bold text-navy">
                Review Saved Bookmarks &amp; Practice
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Switch any concept to Revise for Exams mode for quick keywords and scenario clues.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/bookmarks"
                  className={buttonClasses({ variant: 'outline', size: 'sm' })}
                >
                  View Saved Items
                </Link>
                <Link
                  href="/practice"
                  className={buttonClasses({ variant: 'ghost', size: 'sm' })}
                >
                  Open Practice Arena
                </Link>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
