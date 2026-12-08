'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, CheckSquare } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge, EditorialStatusBadge, type EditorialStatus } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { AdminDashboardOverview, PendingReviewItem } from '@/modules/content-admin/studio.types';

export default function AdminReviewQueuePage() {
  const [items, setItems] = React.useState<PendingReviewItem[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const res = await adminFetchJson<AdminDashboardOverview>('/api/v1/admin/overview');
    setItems(res.pendingReviews);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<AdminDashboardOverview>('/api/v1/admin/overview');
        if (active) setItems(res.pendingReviews);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load review queue.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const quickPublish = async (item: PendingReviewItem) => {
    setError(null);
    setNotice(null);
    try {
      if (item.kind === 'concept') {
        if (item.status === 'in_review' || item.status === 'changes_requested') {
          await adminFetchJson(`/api/v1/admin/studio/concepts/${item.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ workflowAction: 'approve' }),
          });
        }
        await adminFetchJson(`/api/v1/admin/studio/concepts/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ workflowAction: 'publish' }),
        });
      } else if (item.kind === 'question') {
        await adminFetchJson(`/api/v1/admin/questions/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ action: 'publish' }),
        });
      } else {
        await adminFetchJson(`/api/v1/admin/labs/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'published' }),
        });
      }
      await load();
      setNotice(`Published ${item.kind} "${item.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish item.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <CheckSquare className="h-5 w-5 text-orange" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-extrabold text-navy">Review Queue</h1>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Unified admin sign-off queue across concepts, practice questions, and guided AWS labs.
        </p>
      </div>

      {error && (
        <Callout variant="error" title="Queue Action Failed">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Published">
          <p>{notice}</p>
        </Callout>
      )}

      {items.length === 0 ? (
        <Card>
          <p className="text-sm text-ink-muted">
            All concepts, questions, and guided labs have cleared editorial review.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={`${item.kind}-${item.id}`}>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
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
                  <h2 className="font-heading text-lg font-bold text-navy">{item.title}</h2>
                  <p className="text-xs text-ink-muted">{item.subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={item.href} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                    Open Editor
                  </Link>
                  <Button variant="primary" size="sm" onClick={() => void quickPublish(item)}>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Approve & Publish
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
