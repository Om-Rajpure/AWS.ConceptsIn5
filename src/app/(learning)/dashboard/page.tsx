'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Compass,
  Flame,
  FlaskConical,
  PlayCircle,
  Sparkles,
  Target,
} from 'lucide-react';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import {
  DashboardLabsSection,
  type DashboardLabsSummary,
} from '@/components/dashboard/DashboardLabsSection';
import { DashboardPracticeSection } from '@/components/dashboard/DashboardPracticeSection';
import { Badge } from '@/components/ui/Badge';
import { BrandedLoadingIndicator } from '@/components/ui/BrandLogo';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { HorizontalScrollRow } from '@/components/ui/HorizontalScrollRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';
import { SegmentedControl } from '@/components/ui/Tabs';
import { computeStreakDays, useLocalLearningState } from '@/lib/learning-state';
import { allCatalogConcepts, catalogPaths } from '@/modules/learning/editorial-catalog';
import { buildCategoryGroups, getConceptStudyMeta } from '@/modules/learning/catalog-meta';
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

  const categoryGroups = React.useMemo(() => buildCategoryGroups(), []);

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
        <BrandedLoadingIndicator label="Loading your learning dashboard..." />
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

  const isAuthSync = authStatus === 'authenticated' && serverSummary !== null;
  const totalCatalogCount = allCatalogConcepts.length;
  const completedSlugs =
    !isAuthSync && previewMode === 'empty' ? [] : learningState.completedSlugs;
  const completedCount = isAuthSync
    ? serverSummary!.summary.completedConceptsCount
    : completedSlugs.length;
  const totalCount =
    isAuthSync && serverSummary!.summary.totalPublishedConceptsCount > 0
      ? Math.max(serverSummary!.summary.totalPublishedConceptsCount, totalCatalogCount)
      : totalCatalogCount;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const greetingName = isAuthSync
    ? user?.displayName || user?.email?.split('@')[0] || 'Learner'
    : 'Learner';
  const streakDays = computeStreakDays(learningState.activeDates);

  const questionsAttempted = isAuthSync
    ? serverSummary!.summary.questionsAttemptedCount
    : (practiceAnalytics?.questionsAttemptedCount ?? 0);
  const accuracyPercent = isAuthSync
    ? serverSummary!.summary.accuracyPercent
    : (practiceAnalytics?.overallAccuracyPercent ?? null);

  const totalEstimatedMinutesCompleted = allCatalogConcepts
    .filter((c) => completedSlugs.includes(c.slug))
    .reduce((acc, c) => acc + getConceptStudyMeta(c).estimatedMinutes, 0);
  const estimatedHoursLabel =
    totalEstimatedMinutesCompleted > 0
      ? `${(totalEstimatedMinutesCompleted / 60).toFixed(1)} hrs`
      : '0.0 hrs';

  const resumeSlug = isAuthSync
    ? (serverSummary!.resumeItem?.concepts?.slug ??
      serverSummary!.nextRecommendedConcept?.slug ??
      allCatalogConcepts[0]!.slug)
    : (learningState.lastVisitedSlug ?? allCatalogConcepts[0]!.slug);
  const resumeConcept =
    allCatalogConcepts.find((c) => c.slug === resumeSlug) ?? allCatalogConcepts[0]!;

  const dailySuggested =
    allCatalogConcepts.find(
      (c) => c.slug !== resumeConcept.slug && !completedSlugs.includes(c.slug),
    ) ??
    allCatalogConcepts.find((c) => !completedSlugs.includes(c.slug)) ??
    allCatalogConcepts[0]!;

  const clfTotalMinutes = allCatalogConcepts.reduce(
    (acc, c) => acc + getConceptStudyMeta(c).estimatedMinutes,
    0,
  );
  const clfEstHours = (clfTotalMinutes / 60).toFixed(1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* A. Hero Welcome & Stats Strip */}
      <section aria-label="Welcome and learning stats">
        <Card variant="dark" className="relative overflow-hidden">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="orange" className="border-soft-orange/40 bg-orange/25 text-[#FFD7B3]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {isAuthSync ? 'Account Sync Active' : 'Interactive Learning Hub'}
                </Badge>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-white/90">
                  <Flame className="h-3.5 w-3.5 text-soft-orange" aria-hidden="true" />
                  {streakDays > 0 ? `${streakDays}-day streak` : 'Start your streak today'}
                </span>
              </div>

              <h1 className="font-heading text-2xl font-extrabold text-white sm:text-3xl">
                Welcome back, {greetingName}!
              </h1>
              <p className="text-sm text-white/80 sm:text-base">
                Your AWS learning journey continues. Explore concepts in any order, practise
                confidently, and build practical cloud skills.
              </p>
            </div>

            {!isAuthSync && (
              <div className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-1.5 backdrop-blur-xs">
                <SegmentedControl
                  ariaLabel="Dashboard preview state"
                  value={previewMode}
                  onChange={setPreviewMode}
                  options={[
                    { id: 'returning', label: 'Active Workspace' },
                    { id: 'empty', label: 'New Learner' },
                  ]}
                />
              </div>
            )}
          </div>

          <HorizontalScrollRow
            ariaLabel="Learning metrics"
            className="mt-6"
            showArrows={false}
            fadeFromClass="from-[#2B2521]"
            contentClassName="gap-3"
          >
            <div className="min-w-[168px] flex-1 shrink-0 rounded-xl border border-white/12 bg-white/8 p-3.5">
              <p className="text-xs text-white/70">Overall Progress</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-white">
                {progressPercent}%
              </p>
              <ProgressBar value={progressPercent} label="Overall progress" className="mt-2" />
            </div>
            <div className="min-w-[168px] flex-1 shrink-0 rounded-xl border border-white/12 bg-white/8 p-3.5">
              <p className="text-xs text-white/70">Concepts Completed</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-white">
                {completedCount}{' '}
                <span className="text-sm font-medium text-white/65">/ {totalCount}</span>
              </p>
            </div>
            <div className="min-w-[168px] flex-1 shrink-0 rounded-xl border border-white/12 bg-white/8 p-3.5">
              <p className="text-xs text-white/70">Questions Attempted</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-white">
                {questionsAttempted}
              </p>
            </div>
            <div className="min-w-[168px] flex-1 shrink-0 rounded-xl border border-white/12 bg-white/8 p-3.5">
              <p className="text-xs text-white/70">Practice Accuracy</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-soft-orange">
                {accuracyPercent !== null ? `${accuracyPercent}%` : '—'}
              </p>
            </div>
            <div className="min-w-[168px] flex-1 shrink-0 rounded-xl border border-white/12 bg-white/8 p-3.5">
              <p className="text-xs text-white/70">Est. Study Time</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-white">
                {estimatedHoursLabel}
              </p>
            </div>
          </HorizontalScrollRow>
        </Card>
      </section>

      {/* D & Daily Learning Row: Continue Learning + Daily Learning Target */}
      <section aria-label="Continue learning and daily focus" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card variant="warm" className="lg:col-span-7 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="orange">Continue Learning</Badge>
              <span className="text-xs font-medium text-ink-muted">
                {resumeConcept.category}
              </span>
              {learningState.lastVisitedAt && !isAuthSync && (
                <span className="text-xs text-ink-muted">
                  &bull; Last visited{' '}
                  {new Date(learningState.lastVisitedAt).toLocaleDateString()}
                </span>
              )}
            </div>
            <h2 className="mt-2.5 font-heading text-xl font-extrabold text-navy sm:text-2xl">
              {resumeConcept.title}
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">{resumeConcept.shortDescription}</p>
          </div>

          <div className="space-y-3 border-t border-[#E9A66B]/30 pt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-navy">
              <span>
                Status:{' '}
                {completedSlugs.includes(resumeConcept.slug) ? 'Completed' : 'Ready to resume'}
              </span>
              <span>{getConceptStudyMeta(resumeConcept).estimatedMinutes} min read</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href={`/concepts/${resumeConcept.slug}`}
                className={buttonClasses({ variant: 'primary', size: 'md' })}
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Resume Concept
              </Link>
              <Link
                href={`/practice?concept=${resumeConcept.slug}`}
                className={buttonClasses({ variant: 'outline', size: 'md' })}
              >
                Practise Topic
              </Link>
            </div>
          </div>
        </Card>

        <Card variant="featured" className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Badge tone="navy">Daily Learning Focus</Badge>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Target: {learningState.dailyTarget} concept/day
              </span>
            </div>
            <h3 className="font-heading text-lg font-bold text-navy">
              Suggested Next: {dailySuggested.title}
            </h3>
            <p className="text-sm text-ink-muted">{dailySuggested.shortDescription}</p>
          </div>

          <div className="space-y-3 rounded-xl border border-border-subtle bg-canvas p-3.5">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Flashcards &amp; interactive checkpoint ready</span>
              <span className="font-semibold text-navy">
                {getConceptStudyMeta(dailySuggested).estimatedMinutes} min
              </span>
            </div>
            <Link
              href={`/concepts/${dailySuggested.slug}`}
              className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'w-full' })}
            >
              Start Daily Concept
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </section>

      {/* B. Learning Paths Section (moved into Dashboard from Sidebar) */}
      <section aria-label="Learning paths" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange">
              Structured Roadmaps
            </p>
            <h2 className="font-heading text-xl font-extrabold text-navy sm:text-2xl">
              AWS Learning Paths
            </h2>
          </div>
          <Link
            href="/learn"
            className="text-sm font-heading font-semibold text-orange hover:underline"
          >
            View Path Catalog &rarr;
          </Link>
        </div>

        <HorizontalScrollRow ariaLabel="AWS Learning Paths" contentClassName="gap-4 snap-x snap-mandatory">
          {catalogPaths.map((path, index) => {
            const isFeatured = path.availability === 'featured';
            return (
              <Card
                key={path.id}
                variant={isFeatured ? 'featured' : 'subtle'}
                className={
                  index === 0
                    ? 'w-[305px] sm:w-[480px] lg:w-[600px] shrink-0 snap-start'
                    : 'w-[290px] sm:w-[340px] lg:w-[380px] shrink-0 snap-start'
                }
              >
                <div className="flex h-full flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={isFeatured ? 'orange' : 'upcoming'}>
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        {path.certificationCode}
                      </Badge>
                      <Badge tone="neutral" className="capitalize">
                        {isFeatured ? 'Beginner to Exam Ready' : path.level}
                      </Badge>
                      {isFeatured && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />~{clfEstHours} hrs
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 font-heading text-lg font-extrabold text-navy sm:text-xl">
                      {path.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-ink-muted">{path.description}</p>
                  </div>

                  {isFeatured ? (
                    <div className="space-y-3 border-t border-border-subtle pt-4">
                      <ProgressBar
                        value={progressPercent}
                        showValue
                        label={`${completedCount} of ${totalCount} available concepts completed`}
                      />
                      <div className="flex flex-wrap gap-2.5">
                        <Link
                          href={`/concepts/${resumeConcept.slug}`}
                          className={buttonClasses({ variant: 'primary', size: 'sm' })}
                        >
                          Continue Learning
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link
                          href={`/learn/${path.slug}`}
                          className={buttonClasses({ variant: 'outline', size: 'sm' })}
                        >
                          Explore Path
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="border-t border-border-subtle pt-3">
                      <span className="text-xs font-semibold text-ink-muted">
                        Planned after CLF-C02 core architecture launch
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </HorizontalScrollRow>
      </section>

      {/* C. Explore AWS Concepts by Category */}
      <section aria-label="Explore AWS concepts by category" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange">
              Topic-First Mastery
            </p>
            <h2 className="font-heading text-xl font-extrabold text-navy sm:text-2xl">
              Explore AWS Concepts
            </h2>
          </div>
          <Link
            href="/concepts"
            className="text-sm font-heading font-semibold text-orange hover:underline"
          >
            Open All Concepts ({allCatalogConcepts.length}) &rarr;
          </Link>
        </div>

        <HorizontalScrollRow
          ariaLabel="Explore AWS concepts categories"
          contentClassName="gap-4 snap-x snap-mandatory"
        >
          {categoryGroups.map((group) => {
            const doneInCat = group.concepts.filter((c) =>
              completedSlugs.includes(c.slug),
            ).length;
            const catPct =
              group.concepts.length > 0
                ? Math.round((doneInCat / group.concepts.length) * 100)
                : 0;
            return (
              <Card
                key={group.name}
                interactive
                className="flex w-[275px] sm:w-[310px] shrink-0 snap-start flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E8] text-orange">
                      <CategoryIcon iconKey={group.iconKey} className="h-5 w-5" />
                    </span>
                    <Badge tone="neutral">
                      {group.concepts.length}{' '}
                      {group.concepts.length === 1 ? 'concept' : 'concepts'}
                    </Badge>
                  </div>
                  <h3 className="mt-3 font-heading text-base font-extrabold text-navy">
                    {group.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {group.description}
                  </p>
                </div>

                <div className="space-y-3 border-t border-border-subtle pt-3">
                  <ProgressBar
                    value={catPct}
                    label={`${doneInCat}/${group.concepts.length} completed`}
                  />
                  <Link
                    href={`/concepts?category=${encodeURIComponent(group.name)}`}
                    className={buttonClasses({
                      variant: 'outline',
                      size: 'sm',
                      className: 'w-full justify-between',
                    })}
                  >
                    <span>Explore {group.name}</span>
                    <ArrowRight className="h-4 w-4 text-orange" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </HorizontalScrollRow>
      </section>

      {/* E. Practice Overview + Guided Labs */}
      <DashboardPracticeSection analytics={practiceAnalytics} />
      <DashboardLabsSection labsProgress={labsProgress} />

      {/* F. Quick Actions Strip */}
      <section aria-label="Quick actions" className="space-y-3">
        <h2 className="font-heading text-lg font-extrabold text-navy">Quick Shortcuts</h2>
        <HorizontalScrollRow ariaLabel="Quick shortcuts" contentClassName="gap-3">
          <Link
            href="/concepts"
            className="flex min-w-[215px] flex-1 shrink-0 items-center justify-between rounded-2xl border border-border-subtle bg-surface p-4 transition-all hover:border-orange/45 hover:bg-surface-warm"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-5 w-5 text-orange" aria-hidden="true" />
              <span className="font-heading text-sm font-bold text-navy whitespace-nowrap">
                Explore All Concepts
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
          </Link>

          <Link
            href="/practice"
            className="flex min-w-[205px] flex-1 shrink-0 items-center justify-between rounded-2xl border border-border-subtle bg-surface p-4 transition-all hover:border-orange/45 hover:bg-surface-warm"
          >
            <div className="flex items-center gap-3">
              <Target className="h-5 w-5 text-orange" aria-hidden="true" />
              <span className="font-heading text-sm font-bold text-navy whitespace-nowrap">
                Start Practice
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
          </Link>

          <Link
            href="/labs"
            className="flex min-w-[205px] flex-1 shrink-0 items-center justify-between rounded-2xl border border-border-subtle bg-surface p-4 transition-all hover:border-orange/45 hover:bg-surface-warm"
          >
            <div className="flex items-center gap-3">
              <FlaskConical className="h-5 w-5 text-orange" aria-hidden="true" />
              <span className="font-heading text-sm font-bold text-navy whitespace-nowrap">
                Open Guided Labs
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
          </Link>

          <Link
            href="/bookmarks"
            className="flex min-w-[215px] flex-1 shrink-0 items-center justify-between rounded-2xl border border-border-subtle bg-surface p-4 transition-all hover:border-orange/45 hover:bg-surface-warm"
          >
            <div className="flex items-center gap-3">
              <Bookmark className="h-5 w-5 text-orange" aria-hidden="true" />
              <span className="font-heading text-sm font-bold text-navy whitespace-nowrap">
                View Saved Concepts
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
          </Link>
        </HorizontalScrollRow>
      </section>
    </div>
  );
}
