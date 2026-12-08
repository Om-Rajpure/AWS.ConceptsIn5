'use client';

import * as React from 'react';
import Link from 'next/link';
import { FilePlus2, Search } from 'lucide-react';
import { EditorialStatusBadge, type EditorialStatus } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StateNotice } from '@/components/ui/StateNotice';
import { adminContentPreview } from '@/modules/shell-preview/data';

export default function AdminContentLibraryPage() {
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | EditorialStatus>('all');

  const items = adminContentPreview.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.slug.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-navy">Content Library</h1>
          <p className="text-sm text-ink-muted">
            Manage draft, in-review, published, and retired AWS concepts.
          </p>
        </div>
        <Link
          href="/admin/content/new"
          className={buttonClasses({ variant: 'primary', size: 'sm' })}
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          New Concept
        </Link>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or slug..."
              aria-label="Search content library"
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-canvas pl-9 pr-3 text-sm text-ink"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | EditorialStatus)}
            aria-label="Filter by status"
            className="min-h-[44px] rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="in_review">In review</option>
            <option value="published">Published</option>
            <option value="retired">Retired</option>
          </select>
        </div>
      </Card>

      {items.length === 0 ? (
        <StateNotice
          kind="empty"
          title="No content records match your filter"
          description="Adjust the search query or status filter to view concepts."
        />
      ) : (
        <>
          {/* Desktop Table */}
          <Card padded={false} className="hidden overflow-hidden md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-canvas text-xs font-heading uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="border-b border-border-subtle px-5 py-3.5">Title</th>
                  <th className="border-b border-border-subtle px-4 py-3.5">Type</th>
                  <th className="border-b border-border-subtle px-4 py-3.5">Status</th>
                  <th className="border-b border-border-subtle px-4 py-3.5">Updated</th>
                  <th className="border-b border-border-subtle px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-canvas/50">
                    <td className="px-5 py-3.5">
                      <p className="font-heading font-bold text-navy">{item.title}</p>
                      <p className="font-mono text-xs text-ink-muted">{item.slug}</p>
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">{item.type}</td>
                    <td className="px-4 py-3.5">
                      <EditorialStatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">{item.updatedAt}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/content/${item.id}`}
                        className={buttonClasses({ variant: 'outline', size: 'sm' })}
                      >
                        {item.status === 'in_review' ? 'Review' : 'Edit'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {items.map((item) => (
              <Card key={item.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-heading font-bold text-navy">{item.title}</p>
                    <p className="text-xs text-ink-muted">
                      {item.type} &bull; {item.updatedAt}
                    </p>
                  </div>
                  <EditorialStatusBadge status={item.status} />
                </div>
                <div className="mt-3">
                  <Link
                    href={`/admin/content/${item.id}`}
                    className={buttonClasses({ variant: 'outline', size: 'sm', className: 'w-full' })}
                  >
                    {item.status === 'in_review' ? 'Review' : 'Edit'}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
