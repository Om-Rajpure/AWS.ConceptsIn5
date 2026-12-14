'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Flame,
  LayoutDashboard,
  Target,
} from 'lucide-react';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionHeader } from '@/components/ui/SectionHeader';

interface LiveDashboardData {
  completedCount: number;
  totalCount: number;
  bookmarksCount: number;
  accuracyPercent: number | null;
  questionsAttempted: number;
  resumeTitle: string | null;
  resumeSlug: string | null;
}

const SAMPLE_RECENT_CONCEPTS = [
  {
    title: 'AWS Global Infrastructure: Regions, AZs & Edge Network',
    status: 'Completed',
    href: '/concepts/aws-global-infrastructure',
  },
  {
    title: 'AWS Identity and Access Management (IAM)',
    status: 'In Progress',
    href: '/concepts/aws-iam-access-management',
  },
  {
    title: 'AWS Pricing Drivers, Purchasing Options & Billing Tools',
    status: 'Up Next',
    href: '/concepts/aws-pricing-and-billing-basics',
  },
];

const SAMPLE_BOOKMARKS = [
  { label: 'Explicit Deny vs Allow Evaluation', href: '/concepts/aws-iam-access-management' },
  { label: 'Multi-AZ vs Multi-Region Failover', href: '/concepts/aws-global-infrastructure' },
  { label: 'Pricing Calculator vs Cost Explorer', href: '/concepts/aws-pricing-and-billing-basics' },
];

export function DashboardPreviewSection({
  totalConceptsCount,
}: {
  totalConceptsCount: number;
}) {
  const { status, user } = useSessionStatus();
  const [liveData, setLiveData] = React.useState<LiveDashboardData | null>(null);

  React.useEffect(() => {
    if (status !== 'authenticated') {
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const [dashRes, practiceRes] = await Promise.all([
          fetch('/api/v1/me/dashboard', {
            credentials: 'same-origin',
            cache: 'no-store',
          }),
          fetch('/api/v1/practice/analytics', {
            credentials: 'same-origin',
            cache: 'no-store',
          }),
        ]);
        if (!dashRes.ok || cancelled) return;
        const dashJson = (await dashRes.json()) as {
          data?: {
            resumeItem?: {
              concepts?: { slug?: string; title?: string } | null;
            } | null;
            summary?: {
              completedConceptsCount?: number;
              totalPublishedConceptsCount?: number;
              bookmarksCount?: number;
              questionsAttemptedCount?: number;
              accuracyPercent?: number | null;
            };
          };
        };
        const practiceJson = practiceRes.ok
          ? ((await practiceRes.json()) as {
              data?: {
                questionsAttemptedCount?: number;
                overallAccuracyPercent?: number | null;
              };
            })
          : null;

        const summary = dashJson.data?.summary;
        if (!cancelled && summary) {
          setLiveData({
            completedCount: summary.completedConceptsCount ?? 0,
            totalCount: Math.max(
              summary.totalPublishedConceptsCount ?? totalConceptsCount,
              totalConceptsCount,
            ),
            bookmarksCount: summary.bookmarksCount ?? 0,
            accuracyPercent:
              practiceJson?.data?.overallAccuracyPercent ?? summary.accuracyPercent ?? null,
            questionsAttempted:
              practiceJson?.data?.questionsAttemptedCount ?? summary.questionsAttemptedCount ?? 0,
            resumeTitle: dashJson.data?.resumeItem?.concepts?.title ?? null,
            resumeSlug: dashJson.data?.resumeItem?.concepts?.slug ?? null,
          });
        }
      } catch {
        // Ignore non-critical preview fetch errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status, totalConceptsCount]);

  const isLive = status === 'authenticated' && liveData !== null;
  const completedLessons = isLive ? liveData.completedCount : 4;
  const totalLessons = isLive ? liveData.totalCount : totalConceptsCount;
  const progressPercent =
    totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;
  const accuracyDisplay = isLive
    ? liveData.accuracyPercent !== null
      ? `${liveData.accuracyPercent}%`
      : '—'
    : '84%';
  const bookmarksDisplay = isLive ? liveData.bookmarksCount : 3;

  return (
    <section
      id="dashboard-preview"
      aria-labelledby="dashboard-preview-heading"
      className="border-y border-border-subtle bg-canvas-warm/50"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeader
            eyebrow="Learner Workspace"
            titleId="dashboard-preview-heading"
            title="Your learning journey, all in one place."
            description="Track completed AWS concepts, revision bookmarks, study streaks, and CLF-C02 practice performance from one distraction-free dashboard."
          />
          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className={buttonClasses({ variant: 'primary', size: 'md' })}
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Open Dashboard
            </Link>
            {status !== 'authenticated' && (
              <Link
                href="/auth/sign-in"
                className={buttonClasses({ variant: 'outline', size: 'md' })}
              >
                Sign In to Save Progress
              </Link>
            )}
          </div>
        </div>

        {/* Workspace Preview Card */}
        <div className="mt-10 rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_12px_36px_rgba(32,32,32,0.05)] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-icon-warm text-orange">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-heading text-sm font-bold text-navy">
                  {isLive
                    ? `${user?.displayName || user?.email?.split('@')[0] || 'Your'} Learning Snapshot`
                    : 'ConceptsIn5 Learner Dashboard'}
                </p>
                <p className="text-xs text-ink-muted">
                  {isLive
                    ? 'Synced with your signed-in account'
                    : 'Sample preview shown for visitors — sign in to save your own progress'}
                </p>
              </div>
            </div>
            <Badge tone={isLive ? 'success' : 'orange'}>
              {isLive ? 'Live Account Data' : 'Sample Preview'}
            </Badge>
          </div>

          {/* 4 Metric Tiles */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                <span>Overall Progress</span>
                <BookOpen className="h-4 w-4 text-orange" aria-hidden="true" />
              </div>
              <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {progressPercent}%
              </p>
              <ProgressBar
                value={progressPercent}
                label={isLive ? 'Account progress' : 'Sample milestone'}
                className="mt-2.5"
              />
            </div>

            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                <span>Completed Lessons</span>
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
              </div>
              <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {completedLessons}{' '}
                <span className="text-sm font-semibold text-ink-muted">/ {totalLessons}</span>
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {isLive ? 'Recorded in your profile' : 'Sample foundation milestone'}
              </p>
            </div>

            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                <span>{isLive ? 'Questions Attempted' : 'Learning Streak'}</span>
                <Flame className="h-4 w-4 text-orange" aria-hidden="true" />
              </div>
              <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {isLive ? liveData.questionsAttempted : '5 days'}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {isLive ? 'Across CLF-C02 practice runs' : 'Sample active study cadence'}
              </p>
            </div>

            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                <span>Practice Performance</span>
                <Target className="h-4 w-4 text-cloud-blue" aria-hidden="true" />
              </div>
              <p className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {accuracyDisplay}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {isLive ? 'Overall recorded accuracy' : 'Sample quiz accuracy'}
              </p>
            </div>
          </div>

          {/* Recently Studied + Bookmarked Topics */}
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-border-subtle bg-canvas p-4 sm:p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-bold text-navy">
                  {isLive && liveData.resumeTitle ? 'Resume Learning' : 'Recently Studied Concepts'}
                </h3>
                <Link
                  href="/concepts"
                  className="text-xs font-semibold text-orange hover:underline"
                >
                  All Concepts &rarr;
                </Link>
              </div>
              <ul className="mt-3 divide-y divide-border-subtle">
                {isLive && liveData.resumeSlug && liveData.resumeTitle ? (
                  <li className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-sm font-medium text-navy">{liveData.resumeTitle}</span>
                    <Link
                      href={`/concepts/${liveData.resumeSlug}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange/10 px-2.5 py-1 text-xs font-semibold text-orange hover:bg-orange hover:text-white transition-colors"
                    >
                      Resume <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </li>
                ) : (
                  SAMPLE_RECENT_CONCEPTS.map((item) => (
                    <li
                      key={item.title}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <Link
                        href={item.href}
                        className="text-sm font-medium text-navy hover:text-orange transition-colors"
                      >
                        {item.title}
                      </Link>
                      <span className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted">
                        {item.status}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-border-subtle bg-canvas p-4 sm:p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-navy">
                  <Bookmark className="h-4 w-4 text-orange" aria-hidden="true" />
                  Bookmarked Topics ({bookmarksDisplay})
                </h3>
                <Link
                  href="/bookmarks"
                  className="text-xs font-semibold text-orange hover:underline"
                >
                  Open Saved &rarr;
                </Link>
              </div>
              <ul className="mt-3 space-y-2">
                {SAMPLE_BOOKMARKS.map((bm) => (
                  <li key={bm.label}>
                    <Link
                      href={bm.href}
                      className="flex items-center justify-between rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-navy transition-colors hover:border-orange/45 hover:text-orange"
                    >
                      <span>{bm.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
