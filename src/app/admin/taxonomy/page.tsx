'use client';

import * as React from 'react';
import { Layers, Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Badge, EditorialStatusBadge } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { Modal } from '@/components/ui/Modal';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { StudioTaxonomyData } from '@/modules/content-admin/studio.types';

export default function AdminTaxonomyPage() {
  const [data, setData] = React.useState<StudioTaxonomyData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Create form state
  const [kind, setKind] = React.useState<'path' | 'domain' | 'topic'>('topic');
  const [parentId, setParentId] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [extraMeta, setExtraMeta] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  // Delete confirmation modal state
  const [pendingDelete, setPendingDelete] = React.useState<{
    kind: 'path' | 'domain' | 'topic';
    id: string;
    title: string;
  } | null>(null);

  const load = React.useCallback(async () => {
    const res = await adminFetchJson<StudioTaxonomyData>('/api/v1/admin/taxonomy');
    setData(res);
    setParentId((prev) => prev || res.domains[0]?.id || res.paths[0]?.id || '');
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<StudioTaxonomyData>('/api/v1/admin/taxonomy');
        if (active) {
          setData(res);
          setParentId(res.domains[0]?.id || res.paths[0]?.id || '');
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load taxonomy.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload =
        kind === 'path'
          ? {
              kind: 'path',
              title,
              slug,
              description,
              certificationCode: extraMeta || undefined,
              level: 'beginner',
              status: 'draft',
            }
          : kind === 'domain'
            ? {
                kind: 'domain',
                pathId: parentId || data?.paths[0]?.id,
                title,
                slug,
                description,
                examWeight: extraMeta || undefined,
                status: 'draft',
              }
            : {
                kind: 'topic',
                domainId: parentId || data?.domains[0]?.id,
                title,
                slug,
                description,
                learningObjectives: extraMeta
                  ? extraMeta.split('\n').map((s) => s.trim()).filter(Boolean)
                  : [],
                status: 'draft',
              };

      await adminFetchJson('/api/v1/admin/taxonomy', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setTitle('');
      setSlug('');
      setDescription('');
      setExtraMeta('');
      await load();
      setNotice(`Created ${kind} "${title}" as draft.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create taxonomy item.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (
    itemKind: 'path' | 'domain' | 'topic',
    itemId: string,
    currentStatus: string,
  ) => {
    setError(null);
    try {
      const nextStatus = currentStatus === 'published' ? 'draft' : 'published';
      await adminFetchJson(`/api/v1/admin/taxonomy/${itemKind}/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await load();
      setNotice(`Updated ${itemKind} status to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setError(null);
    try {
      await adminFetchJson(`/api/v1/admin/taxonomy/${pendingDelete.kind}/${pendingDelete.id}`, {
        method: 'DELETE',
      });
      setPendingDelete(null);
      await load();
      setNotice(`Deleted ${pendingDelete.kind} "${pendingDelete.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete blocked.');
      setPendingDelete(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-orange" aria-hidden="true" />
            <h1 className="font-heading text-2xl font-extrabold text-navy">
              Taxonomy Management
            </h1>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Create, edit, publish, unpublish, and remove certification paths, domains, and topics.
          </p>
        </div>
      </div>

      {error && (
        <Callout variant="error" title="Taxonomy Error">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Saved">
          <p>{notice}</p>
        </Callout>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create Taxonomy Item Form */}
        <Card className="lg:col-span-4">
          <h2 className="mb-4 font-heading text-lg font-bold text-navy">Add Taxonomy Item</h2>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <Select
              label="Item Level"
              value={kind}
              onChange={(e) => {
                const next = e.target.value as 'path' | 'domain' | 'topic';
                setKind(next);
                if (next === 'domain' && data?.paths[0]) setParentId(data.paths[0].id);
                if (next === 'topic' && data?.domains[0]) setParentId(data.domains[0].id);
              }}
              options={[
                { value: 'path', label: 'Certification Path' },
                { value: 'domain', label: 'Certification Domain' },
                { value: 'topic', label: 'Learning Topic' },
              ]}
            />

            {kind === 'domain' && data && (
              <Select
                label="Parent Certification Path"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                options={data.paths.map((p) => ({ value: p.id, label: p.title }))}
              />
            )}

            {kind === 'topic' && data && (
              <Select
                label="Parent Domain"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                options={data.domains.map((d) => ({ value: d.id, label: d.title }))}
              />
            )}

            <Input
              label="Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'path'
                  ? 'AWS Solutions Architect Associate'
                  : kind === 'domain'
                    ? 'Domain 5 — Resilience'
                    : 'Amazon S3 Storage Classes'
              }
            />

            <Input
              label="Slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g., amazon-s3-storage-classes"
            />

            <Textarea
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Learner-facing summary for this path, domain, or topic."
            />

            <Input
              label={
                kind === 'path'
                  ? 'Certification Code (optional)'
                  : kind === 'domain'
                    ? 'Exam Weight (optional)'
                    : 'Primary Learning Objective (optional)'
              }
              value={extraMeta}
              onChange={(e) => setExtraMeta(e.target.value)}
              placeholder={
                kind === 'path' ? 'SAA-C03' : kind === 'domain' ? '26%' : 'Explain S3 durability tiers'
              }
            />

            <Button type="submit" loading={saving} className="w-full">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create {kind}
            </Button>
          </form>
        </Card>

        {/* Hierarchy Viewer & Status Controls */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <h2 className="mb-3 font-heading text-lg font-bold text-navy">
              Certification Paths ({data?.paths.length ?? 0})
            </h2>
            <div className="space-y-3">
              {(data?.paths ?? []).map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading font-bold text-navy">{p.title}</span>
                      {p.certificationCode && <Badge tone="navy">{p.certificationCode}</Badge>}
                      <EditorialStatusBadge status={p.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">/{p.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTogglePublish('path', p.id, p.status)}
                    >
                      {p.status === 'published' ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${p.title}`}
                      onClick={() => setPendingDelete({ kind: 'path', id: p.id, title: p.title })}
                    >
                      <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-heading text-lg font-bold text-navy">
              Domains ({data?.domains.length ?? 0}) & Topics ({data?.topics.length ?? 0})
            </h2>
            <div className="space-y-4">
              {(data?.domains ?? []).map((dom) => {
                const domTopics = (data?.topics ?? []).filter((t) => t.domainId === dom.id);
                return (
                  <div
                    key={dom.id}
                    className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-3"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading font-bold text-navy">{dom.title}</span>
                          {dom.examWeight && <Badge tone="orange">{dom.examWeight}</Badge>}
                          <EditorialStatusBadge status={dom.status} />
                        </div>
                        <p className="text-xs text-ink-muted">Slug: {dom.slug}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleTogglePublish('domain', dom.id, dom.status)}
                        >
                          {dom.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${dom.title}`}
                          onClick={() =>
                            setPendingDelete({ kind: 'domain', id: dom.id, title: dom.title })
                          }
                        >
                          <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    {domTopics.length > 0 && (
                      <div className="space-y-2 border-t border-border-subtle pt-3">
                        {domTopics.map((topic) => (
                          <div
                            key={topic.id}
                            className="flex flex-col justify-between gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-navy">
                                  {topic.title}
                                </span>
                                <EditorialStatusBadge status={topic.status} />
                                <Badge tone="neutral">{topic.conceptCount} concepts</Badge>
                              </div>
                              <p className="text-xs text-ink-muted">{topic.slug}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleTogglePublish('topic', topic.id, topic.status)
                                }
                              >
                                {topic.status === 'published' ? 'Unpublish' : 'Publish'}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete ${topic.title}`}
                                onClick={() =>
                                  setPendingDelete({
                                    kind: 'topic',
                                    id: topic.id,
                                    title: topic.title,
                                  })
                                }
                              >
                                <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Confirm Taxonomy Deletion"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Are you sure you want to delete{' '}
            <strong>{pendingDelete?.title}</strong>? Child domains, topics, or concepts referencing
            this record will prevent deletion until reassigned.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void confirmDelete()}>
              Delete {pendingDelete?.kind}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
