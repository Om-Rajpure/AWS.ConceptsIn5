'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  FilePlus2,
  FlaskConical,
  HelpCircle,
  Layers,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge, EditorialStatusBadge, type EditorialStatus } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { AdminDashboardOverview } from '@/modules/content-admin/studio.types';

export default function AdminOverviewPage() {
  const [overview, setOverview] = React.useState<AdminDashboardOverview | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await adminFetchJson<AdminDashboardOverview>('/api/v1/admin/overview');
        if (active) setOverview(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl">
        <Callout variant="error" title="Overview Unavailable">
          <p>{error}</p>
        </Callout>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-surface" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-border-subtle bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  const { stats } = overview;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Admin Content Studio
            </h1>
            <Badge tone={overview.mode === 'supabase' ? 'success' : 'navy'}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {overview.mode === 'supabase' ? 'Live Supabase DB' : 'Local Studio Preview'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Two-role governance (<code>user</code> / <code>admin</code>). Manage taxonomy,
            concepts, practice questions, guided labs, assets, and users from one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/admin/content/new" className={buttonClasses({ variant: 'primary', size: 'sm' })}>
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            New Concept
          </Link>
          <Link href="/admin/questions" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            Question Bank
          </Link>
          <Link href="/admin/labs" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Guided Labs
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-semibold uppercase tracking-wide">Registered Users</span>
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-navy">
            {overview.totalUsersCount !== null ? overview.totalUsersCount : '—'}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {overview.totalUsersCount !== null
              ? 'Active & suspended profiles'
              : 'Connect Supabase to view user accounts'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-semibold uppercase tracking-wide">Learning Taxonomy</span>
            <Layers className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-navy">
            {stats.pathsTotal} / {stats.domainsTotal} / {stats.topicsTotal}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Paths / Domains / Topics</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-semibold uppercase tracking-wide">Concepts</span>
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-navy">{stats.conceptsTotal}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {stats.conceptsPublished} published • {stats.conceptsDraft} draft •{' '}
            {stats.conceptsInReview} in review
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-semibold uppercase tracking-wide">Practice Bank</span>
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-navy">{stats.questionsTotal}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {stats.questionsPublished} published original CLF-C02 items
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-semibold uppercase tracking-wide">Guided Labs</span>
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-navy">{stats.labsTotal}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {stats.labsVerifiedTested} live-tested • {stats.labsPendingVerification} awaiting AWS test
          </p>
        </Card>
      </div>

      {/* Review Queue + Recent Audit Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-orange" aria-hidden="true" />
              <h2 className="font-heading text-lg font-bold text-navy">
                Pending Editorial Reviews ({overview.pendingReviews.length})
              </h2>
            </div>
            <Link
              href="/admin/review-queue"
              className="text-xs font-heading font-semibold text-cloud-blue hover:underline"
            >
              Open Queue
            </Link>
          </div>

          {overview.pendingReviews.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border-subtle bg-canvas p-4 text-sm text-ink-muted">
              No concepts, questions, or guided labs are currently waiting for editorial sign-off.
            </p>
          ) : (
            <div className="space-y-3">
              {overview.pendingReviews.slice(0, 6).map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-canvas p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">{item.kind}</Badge>
                      <EditorialStatusBadge
                        status={
                          (['draft', 'in_review', 'approved', 'published', 'retired', 'changes_requested'].includes(
                            item.status,
                          )
                            ? item.status
                            : 'draft') as EditorialStatus
                        }
                      />
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-navy">{item.title}</p>
                    <p className="text-xs text-ink-muted">{item.subtitle}</p>
                  </div>
                  <Link href={item.href} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-navy">Recent Studio Activity</h2>
            <Badge tone="neutral">audit_events</Badge>
          </div>

          {overview.recentActivity.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border-subtle bg-canvas p-4 text-sm text-ink-muted">
              No audit trail events recorded yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {overview.recentActivity.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-navy">{ev.summary}</span>
                    <span className="font-mono text-[11px] text-ink-muted">{ev.action}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {ev.actorLabel} • {new Date(ev.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
