'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  GitBranch,
  Monitor,
  Plus,
  Save,
  Send,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Badge, EditorialStatusBadge } from '@/components/ui/Badge';
import { SegmentedControl } from '@/components/ui/Tabs';
import { Callout } from '@/components/ui/Callout';
import { Modal } from '@/components/ui/Modal';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { StudioConceptRecord } from '@/modules/content-admin/studio.types';
import { cn } from '@/lib/utils';

type EditorTab = 'edit' | 'preview';
type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

interface EditableSection {
  sectionKey: string;
  title: string;
  modeVisibility: 'both' | 'understand' | 'revise';
  blockType: 'paragraph' | 'callout' | 'analogy' | 'diagram';
  bodyText: string;
}

export function LessonEditorShell({ conceptId }: { conceptId: string }) {
  const router = useRouter();
  const isNew = conceptId === 'new';

  const [concept, setConcept] = React.useState<StudioConceptRecord | null>(null);
  const [tab, setTab] = React.useState<EditorTab>('edit');
  const [device, setDevice] = React.useState<PreviewDevice>('desktop');

  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [conceptType, setConceptType] = React.useState<'service' | 'concept' | 'feature' | 'comparison' | 'glossary'>('service');
  const [category, setCategory] = React.useState('Compute');
  const [difficulty, setDifficulty] = React.useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [shortDescription, setShortDescription] = React.useState('');
  const [understandIntro, setUnderstandIntro] = React.useState('');
  const [revisionSummary, setRevisionSummary] = React.useState('');
  const [memoryTricksText, setMemoryTricksText] = React.useState('');
  const [sections, setSections] = React.useState<EditableSection[]>([
    {
      sectionKey: 'core-mental-model',
      title: '1. Core Mental Model',
      modeVisibility: 'both',
      blockType: 'paragraph',
      bodyText: 'Explain the AWS concept clearly in plain English before diving into configuration options.',
    },
  ]);

  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);

  const hydrateFromConcept = React.useCallback((c: StudioConceptRecord) => {
    setConcept(c);
    setTitle(c.title);
    setSlug(c.slug);
    setConceptType(c.conceptType);
    setCategory(c.category);
    setDifficulty(c.difficulty);
    setShortDescription(c.shortDescription);
    const active = c.versions[0];
    if (active) {
      setUnderstandIntro(active.understandIntro);
      setRevisionSummary(active.revisionSummary);
      setMemoryTricksText(active.memoryTricks.join('\n'));
      setSections(
        active.sections.length > 0
          ? active.sections.map((s, idx) => {
              const firstBlock = s.blocks[0];
              const payload = firstBlock?.payload ?? {};
              const text =
                typeof payload.text === 'string'
                  ? payload.text
                  : typeof payload.title === 'string'
                    ? `${payload.title}: ${String(payload.caption ?? '')}`
                    : JSON.stringify(payload);
              const blockType =
                firstBlock?.blockType === 'callout' ||
                firstBlock?.blockType === 'analogy' ||
                firstBlock?.blockType === 'diagram'
                  ? firstBlock.blockType
                  : 'paragraph';
              return {
                sectionKey: s.sectionKey || `section-${idx + 1}`,
                title: s.title,
                modeVisibility: s.modeVisibility,
                blockType,
                bodyText: text,
              };
            })
          : [],
      );
    }
  }, []);

  React.useEffect(() => {
    if (isNew) return;
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<{ concept: StudioConceptRecord }>(
          `/api/v1/admin/studio/concepts/${conceptId}`,
        );
        if (active) hydrateFromConcept(res.concept);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load concept.');
      }
    })();
    return () => {
      active = false;
    };
  }, [conceptId, isNew, hydrateFromConcept]);

  const activeVersion = concept?.versions[0];
  const isPublishedLocked = activeVersion?.status === 'published';

  const buildSectionsPayload = () =>
    sections.map((sec, idx) => ({
      sectionKey: sec.sectionKey || `section-${idx + 1}`,
      title: sec.title,
      modeVisibility: sec.modeVisibility,
      sortOrder: idx,
      isTocVisible: true,
      blocks: [
        sec.blockType === 'diagram'
          ? {
              blockType: 'diagram' as const,
              sortOrder: 0,
              payload: {
                diagramId: 'aws-shared-responsibility',
                title: sec.title,
                altText: sec.bodyText || sec.title,
                caption: sec.bodyText,
              },
            }
          : sec.blockType === 'callout'
            ? {
                blockType: 'callout' as const,
                sortOrder: 0,
                payload: {
                  variant: 'exam-tip' as const,
                  title: sec.title,
                  text: sec.bodyText,
                },
              }
            : sec.blockType === 'analogy'
              ? {
                  blockType: 'analogy' as const,
                  sortOrder: 0,
                  payload: {
                    title: sec.title,
                    text: sec.bodyText,
                  },
                }
              : {
                  blockType: 'paragraph' as const,
                  sortOrder: 0,
                  payload: {
                    text: sec.bodyText,
                  },
                },
      ],
    }));

  const saveOrTransition = async (
    workflowAction?:
      | 'save_draft'
      | 'submit_review'
      | 'approve'
      | 'request_changes'
      | 'publish'
      | 'unpublish'
      | 'create_new_version',
  ) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const memoryTricks = memoryTricksText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      if (isNew || !concept) {
        const created = await adminFetchJson<{ concept: StudioConceptRecord }>(
          '/api/v1/admin/studio/concepts',
          {
            method: 'POST',
            body: JSON.stringify({
              title,
              slug,
              conceptType,
              category,
              difficulty,
              shortDescription: shortDescription || title,
              understandIntro: understandIntro || shortDescription || title,
              revisionSummary: revisionSummary || shortDescription || title,
              memoryTricks,
              sections: buildSectionsPayload(),
            }),
          },
        );
        setNotice(`Created concept "${created.concept.title}" draft v1.`);
        router.replace(`/admin/content/${created.concept.id}`);
        return;
      }

      const bodyPayload =
        workflowAction === 'create_new_version' || workflowAction === 'unpublish'
          ? { workflowAction }
          : isPublishedLocked
            ? { workflowAction }
            : {
                title,
                conceptType,
                category,
                difficulty,
                shortDescription,
                understandIntro,
                revisionSummary,
                memoryTricks,
                sections: buildSectionsPayload(),
                workflowAction: workflowAction ?? 'save_draft',
              };

      const res = await adminFetchJson<{ concept: StudioConceptRecord }>(
        `/api/v1/admin/studio/concepts/${concept.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(bodyPayload),
        },
      );
      hydrateFromConcept(res.concept);
      setNotice(`Concept updated (${res.concept.versions[0]?.status ?? 'saved'}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save concept.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!concept) return;
    setError(null);
    try {
      await adminFetchJson(`/api/v1/admin/studio/concepts/${concept.id}`, { method: 'DELETE' });
      router.push('/admin/content');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
      setDeleteModalOpen(false);
    }
  };

  const addSection = () => {
    const idx = sections.length + 1;
    setSections((prev) => [
      ...prev,
      {
        sectionKey: `section-${idx}`,
        title: `${idx}. New Concept Section`,
        modeVisibility: 'both',
        blockType: 'paragraph',
        bodyText: 'Add clear explanation text or exam comparison details here.',
      },
    ]);
  };

  const previewWidthClass =
    device === 'mobile' ? 'max-w-[390px]' : device === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link href="/admin/content" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Library
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl font-extrabold text-navy sm:text-2xl">
                {isNew ? 'New Concept Draft' : title || 'Edit Concept'}
              </h1>
              <EditorialStatusBadge status={activeVersion?.status ?? 'draft'} />
              {activeVersion && <Badge tone="neutral">v{activeVersion.versionNumber}</Badge>}
            </div>
            <p className="text-xs text-ink-muted">
              Published versions stay immutable; create a new draft version to revise live lessons.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            ariaLabel="Editor view"
            value={tab}
            onChange={setTab}
            options={[
              { id: 'edit', label: 'Edit Concept' },
              { id: 'preview', label: 'Live Preview' },
            ]}
          />

          {isPublishedLocked ? (
            <>
              <Button
                variant="primary"
                size="sm"
                loading={saving}
                onClick={() => void saveOrTransition('create_new_version')}
              >
                <GitBranch className="h-4 w-4" aria-hidden="true" />
                Create New Draft Version
              </Button>
              <Button
                variant="outline"
                size="sm"
                loading={saving}
                onClick={() => void saveOrTransition('unpublish')}
              >
                Unpublish
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              onClick={() => void saveOrTransition('save_draft')}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Draft
            </Button>
          )}
        </div>
      </div>

      {isPublishedLocked && (
        <Callout variant="warning" title="Immutable Published Snapshot">
          <p>
            Version {activeVersion?.versionNumber} is currently live for learners. Create a new
            draft version (or unpublish) before editing lesson sections or mode summaries.
          </p>
        </Callout>
      )}
      {error && (
        <Callout variant="error" title="Error">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Saved">
          <p>{notice}</p>
        </Callout>
      )}

      {tab === 'edit' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card>
              <h2 className="mb-4 font-heading text-lg font-bold text-navy">Concept Metadata</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Concept Title"
                  required
                  disabled={isPublishedLocked}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Amazon S3"
                />
                <Input
                  label="URL Slug"
                  required
                  disabled={!isNew}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g., amazon-s3"
                />
                <Select
                  label="Concept Type"
                  disabled={isPublishedLocked}
                  value={conceptType}
                  onChange={(e) =>
                    setConceptType(
                      e.target.value as 'service' | 'concept' | 'feature' | 'comparison' | 'glossary',
                    )
                  }
                  options={[
                    { value: 'service', label: 'AWS Service' },
                    { value: 'concept', label: 'Core Concept' },
                    { value: 'feature', label: 'Feature' },
                    { value: 'comparison', label: 'Comparison' },
                    { value: 'glossary', label: 'Glossary Term' },
                  ]}
                />
                <Input
                  label="Category"
                  disabled={isPublishedLocked}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
                <Select
                  label="Difficulty"
                  disabled={isPublishedLocked}
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                  }
                  options={[
                    { value: 'beginner', label: 'Beginner' },
                    { value: 'intermediate', label: 'Intermediate' },
                    { value: 'advanced', label: 'Advanced' },
                  ]}
                />
                <Input
                  label="Short Description"
                  required
                  disabled={isPublishedLocked}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                />
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-navy">
                Dual-Mode Content Summaries
              </h2>
              <Textarea
                label="Understand Completely Intro"
                disabled={isPublishedLocked}
                value={understandIntro}
                onChange={(e) => setUnderstandIntro(e.target.value)}
              />
              <Textarea
                label="Revise for Exams Summary"
                disabled={isPublishedLocked}
                value={revisionSummary}
                onChange={(e) => setRevisionSummary(e.target.value)}
              />
              <Textarea
                label="Memory Tricks (one per line)"
                disabled={isPublishedLocked}
                value={memoryTricksText}
                onChange={(e) => setMemoryTricksText(e.target.value)}
              />
            </Card>

            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-navy">
                  Sections & Blocks ({sections.length})
                </h2>
                {!isPublishedLocked && (
                  <Button variant="outline" size="sm" onClick={addSection}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Section
                  </Button>
                )}
              </div>

              <div className="space-y-4">
                {sections.map((sec, idx) => (
                  <div
                    key={`${sec.sectionKey}-${idx}`}
                    className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <Input
                        label="Section Title"
                        disabled={isPublishedLocked}
                        value={sec.title}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item,
                            ),
                          )
                        }
                      />
                      <Select
                        label="Mode Visibility"
                        disabled={isPublishedLocked}
                        value={sec.modeVisibility}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    modeVisibility: e.target.value as 'both' | 'understand' | 'revise',
                                  }
                                : item,
                            ),
                          )
                        }
                        options={[
                          { value: 'both', label: 'Both Modes' },
                          { value: 'understand', label: 'Understand Mode' },
                          { value: 'revise', label: 'Revise Mode' },
                        ]}
                      />
                      <Select
                        label="Block Type"
                        disabled={isPublishedLocked}
                        value={sec.blockType}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    blockType: e.target.value as EditableSection['blockType'],
                                  }
                                : item,
                            ),
                          )
                        }
                        options={[
                          { value: 'paragraph', label: 'Paragraph' },
                          { value: 'callout', label: 'Exam Tip Callout' },
                          { value: 'analogy', label: 'Real-World Analogy' },
                          { value: 'diagram', label: 'Original Diagram' },
                        ]}
                      />
                    </div>
                    <Textarea
                      label="Block Content"
                      disabled={isPublishedLocked}
                      value={sec.bodyText}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, bodyText: e.target.value } : item,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <Card className="space-y-3">
              <h2 className="font-heading text-base font-bold text-navy">Workflow Actions</h2>
              {activeVersion?.status === 'draft' && (
                <Button
                  variant="secondary"
                  className="w-full"
                  loading={saving}
                  onClick={() => void saveOrTransition('submit_review')}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Submit for Review
                </Button>
              )}
              {(activeVersion?.status === 'in_review' ||
                activeVersion?.status === 'changes_requested') && (
                <>
                  <Button
                    variant="secondary"
                    className="w-full"
                    loading={saving}
                    onClick={() => void saveOrTransition('approve')}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Approve Version
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    loading={saving}
                    onClick={() => void saveOrTransition('request_changes')}
                  >
                    Request Changes
                  </Button>
                </>
              )}
              {activeVersion?.status === 'approved' && (
                <Button
                  variant="primary"
                  className="w-full"
                  loading={saving}
                  onClick={() => void saveOrTransition('publish')}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Publish to Learners
                </Button>
              )}
              {!isNew && (
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => setDeleteModalOpen(true)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete Concept
                </Button>
              )}
            </Card>

            {concept && (
              <Card className="space-y-2.5">
                <h2 className="font-heading text-base font-bold text-navy">Version History</h2>
                {concept.versions.map((v) => (
                  <div
                    key={v.versionId}
                    className="flex items-center justify-between rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-navy">v{v.versionNumber}</p>
                      <p className="text-ink-muted">{v.changeSummary ?? 'Snapshot'}</p>
                    </div>
                    <EditorialStatusBadge status={v.status} />
                  </div>
                ))}
              </Card>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">Responsive Learner Reading Preview</p>
            <div className="flex items-center gap-2">
              {(['desktop', 'tablet', 'mobile'] as const).map((d) => {
                const Icon = d === 'desktop' ? Monitor : d === 'tablet' ? Tablet : Smartphone;
                return (
                  <Button
                    key={d}
                    variant={device === d ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setDevice(d)}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="capitalize">{d}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div className={cn('mx-auto transition-all duration-200', previewWidthClass)}>
            <Card className="space-y-5">
              <div>
                <Badge tone="navy">{category}</Badge>
                <h2 className="mt-2 font-heading text-2xl font-extrabold text-navy">
                  {title || 'Untitled Concept'}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">{shortDescription}</p>
              </div>
              <Callout variant="info" title="Understand Completely">
                <p>{understandIntro}</p>
              </Callout>
              <Callout variant="exam-tip" title="Revise for Exams">
                <p>{revisionSummary}</p>
              </Callout>
              {sections.map((sec, idx) => (
                <div key={idx} className="rounded-xl border border-border-subtle bg-canvas p-4">
                  <div className="mb-1 flex items-center justify-between">
                    <h3 className="font-heading font-bold text-navy">{sec.title}</h3>
                    <Badge tone="neutral">{sec.modeVisibility}</Badge>
                  </div>
                  <p className="text-sm text-ink">{sec.bodyText}</p>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Concept Deletion"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Delete <strong>{title}</strong> and its version history? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void confirmDelete()}>
              Delete Concept
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
