'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { Badge, EditorialStatusBadge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { SegmentedControl } from '@/components/ui/Tabs';
import { cn } from '@/lib/utils';

type EditorSection = {
  id: string;
  title: string;
  modeVisibility: 'both' | 'understand' | 'revise';
  blockType: 'paragraph' | 'heading' | 'list' | 'table' | 'image' | 'diagram' | 'callout' | 'code';
  sampleText: string;
};

const blockTypes: { id: EditorSection['blockType']; label: string }[] = [
  { id: 'paragraph', label: 'Paragraph' },
  { id: 'heading', label: 'Heading' },
  { id: 'list', label: 'List' },
  { id: 'table', label: 'Table' },
  { id: 'image', label: 'Image' },
  { id: 'diagram', label: 'Diagram' },
  { id: 'callout', label: 'Callout' },
  { id: 'code', label: 'Code' },
];

export function LessonEditorShell({ conceptId }: { conceptId: string }) {
  const isNew = conceptId === 'new';
  const [title, setTitle] = React.useState(
    isNew ? '' : 'AWS Global Infrastructure (Shell Preview)',
  );
  const [slug, setSlug] = React.useState(
    isNew ? '' : 'aws-global-infrastructure-preview',
  );
  const [category, setCategory] = React.useState('foundations');
  const [sections, setSections] = React.useState<EditorSection[]>([
    {
      id: 'sec-1',
      title: '1. What is it & why it exists',
      modeVisibility: 'both',
      blockType: 'paragraph',
      sampleText: 'Draft structured explanation block (no arbitrary HTML).',
    },
    {
      id: 'sec-2',
      title: '2. Visual Architecture',
      modeVisibility: 'understand',
      blockType: 'diagram',
      sampleText: 'Original SVG Region & AZ diagram asset.',
    },
  ]);

  const [showBlockPicker, setShowBlockPicker] = React.useState(false);
  const [selectedBlockType, setSelectedBlockType] =
    React.useState<EditorSection['blockType']>('paragraph');
  const [previewMode, setPreviewMode] = React.useState<'edit' | 'preview'>('edit');
  const [previewWidth, setPreviewWidth] = React.useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);

  const [sourceChecked, setSourceChecked] = React.useState(false);
  const [correctionsChecked, setCorrectionsChecked] = React.useState(false);
  const [questionsChecked, setQuestionsChecked] = React.useState(false);

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const currentItem = next[index];
      const swapItem = next[target];
      if (!currentItem || !swapItem) return prev;
      next[index] = swapItem;
      next[target] = currentItem;
      return next;
    });
  };

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: `sec-${Date.now()}`,
        title: `${prev.length + 1}. New ${selectedBlockType} section`,
        modeVisibility: 'both',
        blockType: selectedBlockType,
        sampleText: `Typed ${selectedBlockType} block content placeholder.`,
      },
    ]);
    setShowBlockPicker(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/content"
            className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Library
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-xl font-extrabold text-navy sm:text-2xl">
                {isNew ? 'New Concept Draft' : title || 'Edit Concept'}
              </h1>
              <EditorialStatusBadge status="draft" />
            </div>
            <p className="text-xs text-ink-muted">
              Immutable versioning: editing published concepts creates a new draft version.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            ariaLabel="Editor view"
            value={previewMode}
            onChange={setPreviewMode}
            options={[
              { id: 'edit', label: 'Edit Blocks' },
              { id: 'preview', label: 'Preview & Publish' },
            ]}
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              setSavedNotice(
                'Phase 1 UI Shell: draft persistence and audit logging connect in Phase 2.',
              )
            }
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Draft
          </Button>
        </div>
      </div>

      {savedNotice && (
        <Callout variant="info" title="Draft Action">
          <p>{savedNotice}</p>
        </Callout>
      )}

      {previewMode === 'edit' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card>
              <h2 className="mb-4 font-heading text-lg font-bold text-navy">Concept Metadata</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Concept Title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Amazon S3"
                />
                <Input
                  label="URL Slug"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g., amazon-s3"
                />
                <Select
                  label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  options={[
                    { value: 'foundations', label: 'Cloud Foundations' },
                    { value: 'security', label: 'Security & IAM' },
                    { value: 'compute', label: 'Compute' },
                    { value: 'storage', label: 'Storage' },
                    { value: 'networking', label: 'Networking' },
                    { value: 'billing', label: 'Billing & Pricing' },
                  ]}
                />
                <Input
                  label="Primary Learning Path"
                  defaultValue="CLF-C02 — Domain 1"
                  readOnly
                />
              </div>
            </Card>

            <Card>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading text-lg font-bold text-navy">
                    Structured Lesson Sections
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Keyboard-accessible up/down reordering. Only validated typed blocks allowed.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowBlockPicker((v) => !v)}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Block
                </Button>
              </div>

              {showBlockPicker && (
                <div className="mb-5 rounded-xl border border-cloud-blue/25 bg-canvas p-4">
                  <p className="mb-2 text-xs font-heading font-bold uppercase tracking-wider text-navy">
                    Select Typed Block
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {blockTypes.map((bt) => (
                      <button
                        key={bt.id}
                        type="button"
                        onClick={() => setSelectedBlockType(bt.id)}
                        className={cn(
                          'min-h-[36px] rounded-lg border px-3 text-xs font-heading font-semibold cursor-pointer',
                          selectedBlockType === bt.id
                            ? 'border-orange bg-orange/10 text-orange'
                            : 'border-border-subtle bg-surface text-ink hover:text-navy',
                        )}
                      >
                        {bt.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button variant="primary" size="sm" onClick={addSection}>
                      Insert {selectedBlockType}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowBlockPicker(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="rounded-xl border border-border-subtle bg-canvas p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone="navy">{sec.blockType}</Badge>
                        <Badge tone="neutral">Mode: {sec.modeVisibility}</Badge>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${sec.title} up`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-surface text-navy disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === sections.length - 1}
                          aria-label={`Move ${sec.title} down`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-surface text-navy disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSections((prev) => prev.filter((item) => item.id !== sec.id))
                          }
                          aria-label={`Remove ${sec.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-surface text-error hover:bg-error/10 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 font-heading text-sm font-bold text-navy">{sec.title}</p>
                    <p className="mt-1 text-xs text-ink-muted">{sec.sampleText}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <Card>
              <h2 className="font-heading text-base font-bold text-navy">
                Reference &amp; Provenance
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Keep private lecture documents in the private editorial bucket. Track corrections
                and verified additions separately.
              </p>
              <div className="mt-4 space-y-3">
                <Textarea
                  label="Editorial / Correction Note"
                  placeholder="Record corrections against reference notes or official AWS docs..."
                />
                <Button variant="outline" size="sm" className="w-full">
                  Attach Private Reference (Phase 2)
                </Button>
              </div>
            </Card>

            <Card>
              <h2 className="font-heading text-base font-bold text-navy">Workflow Actions</h2>
              <div className="mt-3 flex flex-col gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSavedNotice('Submit for review is enabled in Phase 2.')}
                >
                  Submit for Review
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewMode('preview')}
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Open Preview &amp; Publish Panel
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-heading text-sm font-bold text-navy">
                Responsive Preview Width
              </p>
              <SegmentedControl
                ariaLabel="Preview viewport width"
                value={previewWidth}
                onChange={setPreviewWidth}
                options={[
                  { id: 'desktop', label: 'Desktop' },
                  { id: 'tablet', label: 'Tablet' },
                  { id: 'mobile', label: 'Mobile' },
                ]}
              />
            </div>
            <div
              className={cn(
                'mx-auto mt-5 rounded-xl border border-border-subtle bg-canvas p-5 transition-all',
                previewWidth === 'desktop' && 'w-full',
                previewWidth === 'tablet' && 'max-w-[768px]',
                previewWidth === 'mobile' && 'max-w-[390px]',
              )}
            >
              <Badge tone="navy">{category}</Badge>
              <h2 className="mt-2 font-heading text-2xl font-extrabold text-navy">
                {title || 'Untitled Concept'}
              </h2>
              <div className="mt-4 space-y-4">
                {sections.map((s) => (
                  <div key={s.id} className="rounded-lg border border-border-subtle bg-surface p-4">
                    <p className="font-heading text-sm font-bold text-navy">{s.title}</p>
                    <p className="mt-1 text-sm text-ink-muted">{s.sampleText}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <h2 className="font-heading text-lg font-bold text-navy">Editorial Review Panel</h2>
              <div className="mt-3 space-y-2.5 text-sm">
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={sourceChecked}
                    onChange={(e) => setSourceChecked(e.target.checked)}
                    className="h-4 w-4 accent-orange"
                  />
                  <span>No tutorial screenshots reused or traced</span>
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={correctionsChecked}
                    onChange={(e) => setCorrectionsChecked(e.target.checked)}
                    className="h-4 w-4 accent-orange"
                  />
                  <span>Corrections &amp; AWS claims verified against official docs</span>
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={questionsChecked}
                    onChange={(e) => setQuestionsChecked(e.target.checked)}
                    className="h-4 w-4 accent-orange"
                  />
                  <span>Practice questions &amp; explanations reviewed</span>
                </label>
              </div>
            </Card>

            <Card>
              <h2 className="font-heading text-lg font-bold text-navy">Publish Panel</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Requires Publisher/Admin role and passing editorial checklist.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  disabled={!(sourceChecked && correctionsChecked && questionsChecked)}
                  onClick={() =>
                    setSavedNotice(
                      'Transactional publishing & audit logging will execute in Phase 2.',
                    )
                  }
                >
                  Publish Version (Phase 2)
                </Button>
                <Button variant="outline" onClick={() => setPreviewMode('edit')}>
                  Back to Editor
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
