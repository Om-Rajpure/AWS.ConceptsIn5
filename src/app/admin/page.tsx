import Link from 'next/link';
import { FilePlus2, HelpCircle, ShieldAlert } from 'lucide-react';
import { Badge, EditorialStatusBadge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { adminContentPreview } from '@/modules/shell-preview/data';

export const metadata = {
  title: 'Admin Content Studio',
};

export default function AdminOverviewPage() {
  const draftsCount = adminContentPreview.filter((c) => c.status === 'draft').length;
  const reviewCount = adminContentPreview.filter((c) => c.status === 'in_review').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Content Studio
            </h1>
            <Badge tone="warning">Phase 1 UI Shell</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Create, review, version, and publish AWS learning content safely.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/content/new"
            className={buttonClasses({ variant: 'primary', size: 'sm' })}
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Create Concept
          </Link>
          <Link
            href="/admin/questions"
            className={buttonClasses({ variant: 'outline', size: 'sm' })}
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            Create Question
          </Link>
        </div>
      </div>

      <Callout variant="warning" title="Authorization Boundary Notice">
        <p className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            This Phase 1 Admin Shell is accessible for UI/UX inspection only. Server-side RBAC,
            Supabase Auth checks, RLS, and immutable version publishing will lock down all{' '}
            <code>/admin</code> routes in Phases 2 and 4.
          </span>
        </p>
      </Callout>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
            Drafts
          </p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-navy">{draftsCount}</p>
        </Card>
        <Card>
          <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
            Awaiting Review
          </p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-cloud-blue">{reviewCount}</p>
        </Card>
        <Card>
          <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
            Published
          </p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-success">0</p>
        </Card>
        <Card>
          <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
            Retired
          </p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-ink-muted">0</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-navy">Recently Updated</h2>
            <Link href="/admin/content" className="text-xs font-semibold text-orange hover:underline">
              View all &rarr;
            </Link>
          </div>
          <div className="divide-y divide-border-subtle">
            {adminContentPreview.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-heading text-sm font-bold text-navy">{item.title}</p>
                  <p className="text-xs text-ink-muted">
                    {item.type} &bull; {item.category} &bull; Updated {item.updatedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <EditorialStatusBadge status={item.status} />
                  <Link
                    href={`/admin/content/${item.id}`}
                    className={buttonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-navy">Review Queue</h2>
            <Link
              href="/admin/review-queue"
              className="text-xs font-semibold text-orange hover:underline"
            >
              Open queue &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {adminContentPreview
              .filter((c) => c.status === 'in_review')
              .map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5"
                >
                  <div>
                    <p className="font-heading text-sm font-bold text-navy">{item.title}</p>
                    <p className="text-xs text-ink-muted">
                      v{item.version} &bull; Owner: {item.owner}
                    </p>
                  </div>
                  <Link
                    href={`/admin/content/${item.id}`}
                    className={buttonClasses({ variant: 'primary', size: 'sm' })}
                  >
                    Review
                  </Link>
                </div>
              ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
