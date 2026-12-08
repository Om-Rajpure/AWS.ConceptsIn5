'use client';

import * as React from 'react';
import Link from 'next/link';
import { FilePlus2, Search, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/FormControls';
import { Badge, EditorialStatusBadge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Modal } from '@/components/ui/Modal';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { StudioConceptRecord } from '@/modules/content-admin/studio.types';

export default function AdminContentLibraryPage() {
  const [items, setItems] = React.useState<StudioConceptRecord[]>([]);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<string>('all');
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<StudioConceptRecord | null>(null);

  const load = React.useCallback(async () => {
    const res = await adminFetchJson<{ items: StudioConceptRecord[] }>(
      '/api/v1/admin/studio/concepts',
    );
    setItems(res.items);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<{ items: StudioConceptRecord[] }>(
          '/api/v1/admin/studio/concepts',
        );
        if (active) setItems(res.items);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load concepts.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      const latestStatus = item.versions[0]?.status ?? item.status;
      if (statusFilter !== 'all' && item.status !== statusFilter && latestStatus !== statusFilter) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.slug.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, statusFilter]);

  const handleUnpublish = async (concept: StudioConceptRecord) => {
    setError(null);
    setNotice(null);
    try {
      await adminFetchJson(`/api/v1/admin/studio/concepts/${concept.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ workflowAction: 'unpublish' }),
      });
      await load();
      setNotice(`Unpublished "${concept.title}" and opened a new draft version.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unpublish concept.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setError(null);
    try {
      await adminFetchJson(`/api/v1/admin/studio/concepts/${pendingDelete.id}`, {
        method: 'DELETE',
      });
      setNotice(`Deleted concept "${pendingDelete.title}".`);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete concept.');
      setPendingDelete(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-navy">Content Library</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage concepts, immutable published versions, drafts, and dual-mode lesson blocks.
          </p>
        </div>
        <Link href="/admin/content/new" className={buttonClasses({ variant: 'primary', size: 'md' })}>
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          New Concept
        </Link>
      </div>

      {error && (
        <Callout variant="error" title="Content Action Failed">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Updated">
          <p>{notice}</p>
        </Callout>
      )}

      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label="Search Concepts"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by title, slug, or category..."
            />
          </div>
          <Select
            label="Editorial Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'draft', label: 'Draft' },
              { value: 'in_review', label: 'In review' },
              { value: 'approved', label: 'Approved' },
              { value: 'changes_requested', label: 'Changes requested' },
              { value: 'published', label: 'Published' },
            ]}
          />
        </div>
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-subtle bg-canvas text-xs font-semibold uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-3 sm:px-5">Concept</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Versions</th>
                <th className="px-4 py-3 text-right sm:px-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filtered.map((item) => {
                const latest = item.versions[0];
                return (
                  <tr key={item.id} className="hover:bg-canvas/60">
                    <td className="px-4 py-3.5 sm:px-5">
                      <p className="font-heading font-bold text-navy">{item.title}</p>
                      <p className="text-xs text-ink-muted">/{item.slug}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="neutral">{item.category}</Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <EditorialStatusBadge status={latest?.status ?? 'draft'} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-ink-muted">
                      v{item.currentVersionNumber} ({item.versions.length} total)
                    </td>
                    <td className="px-4 py-3.5 text-right sm:px-5">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Link
                          href={`/admin/content/${item.id}`}
                          className={buttonClasses({ variant: 'outline', size: 'sm' })}
                        >
                          Edit & Preview
                        </Link>
                        {item.status === 'published' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleUnpublish(item)}
                          >
                            Unpublish
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => setPendingDelete(item)}
                        >
                          <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-ink-muted">
                    <Search className="mx-auto mb-2 h-5 w-5" aria-hidden="true" />
                    No concepts match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Concept"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Permanently remove <strong>{pendingDelete?.title}</strong> and all draft/version history?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void confirmDelete()}>
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
