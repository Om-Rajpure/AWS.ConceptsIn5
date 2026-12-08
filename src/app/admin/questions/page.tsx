'use client';

import * as React from 'react';
import { Eye, HelpCircle, Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Badge, EditorialStatusBadge } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { Modal } from '@/components/ui/Modal';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { StudioQuestionRecord } from '@/modules/content-admin/studio.types';

interface OptionDraft {
  optionKey: string;
  optionText: string;
  isCorrect: boolean;
  optionExplanation: string;
  sortOrder: number;
}

const DEFAULT_OPTIONS: OptionDraft[] = [
  { optionKey: 'A', optionText: '', isCorrect: true, optionExplanation: '', sortOrder: 0 },
  { optionKey: 'B', optionText: '', isCorrect: false, optionExplanation: '', sortOrder: 1 },
  { optionKey: 'C', optionText: '', isCorrect: false, optionExplanation: '', sortOrder: 2 },
  { optionKey: 'D', optionText: '', isCorrect: false, optionExplanation: '', sortOrder: 3 },
];

export default function AdminQuestionsPage() {
  const [items, setItems] = React.useState<StudioQuestionRecord[]>([]);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Create / edit modal state
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [questionType, setQuestionType] = React.useState<'mcq_single' | 'msq_multiple'>('mcq_single');
  const [domainSlug, setDomainSlug] = React.useState('cloud-concepts');
  const [topicSlug, setTopicSlug] = React.useState('cloud-computing-foundations');
  const [conceptSlug, setConceptSlug] = React.useState('aws-global-infrastructure');
  const [difficulty, setDifficulty] = React.useState<'easy' | 'medium' | 'hard'>('medium');
  const [stem, setStem] = React.useState('');
  const [scenarioContext, setScenarioContext] = React.useState('');
  const [explanation, setExplanation] = React.useState('');
  const [sourceNote, setSourceNote] = React.useState('Original ConceptsIn5 CLF-C02 Practice Item');
  const [verificationNotes, setVerificationNotes] = React.useState('');
  const [options, setOptions] = React.useState<OptionDraft[]>(DEFAULT_OPTIONS);
  const [saving, setSaving] = React.useState(false);

  const [previewItem, setPreviewItem] = React.useState<StudioQuestionRecord | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<StudioQuestionRecord | null>(null);

  const load = React.useCallback(async () => {
    const res = await adminFetchJson<{ items: StudioQuestionRecord[] }>('/api/v1/admin/questions');
    setItems(res.items);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<{ items: StudioQuestionRecord[] }>('/api/v1/admin/questions');
        if (active) setItems(res.items);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load question bank.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const openNewModal = () => {
    setEditingId(null);
    setQuestionType('mcq_single');
    setDomainSlug('cloud-concepts');
    setTopicSlug('cloud-computing-foundations');
    setConceptSlug('aws-global-infrastructure');
    setDifficulty('medium');
    setStem('');
    setScenarioContext('');
    setExplanation('');
    setSourceNote('Original ConceptsIn5 CLF-C02 Practice Item');
    setVerificationNotes('');
    setOptions(structuredClone(DEFAULT_OPTIONS));
    setEditorOpen(true);
  };

  const openEditModal = (q: StudioQuestionRecord) => {
    setEditingId(q.questionId);
    setQuestionType(q.questionType);
    setDomainSlug(q.domainSlug);
    setTopicSlug(q.topicSlug);
    setConceptSlug(q.conceptSlug ?? '');
    setDifficulty(q.difficulty);
    setStem(q.stem);
    setScenarioContext(q.scenarioContext ?? '');
    setExplanation(q.explanation);
    setSourceNote(q.sourceNote ?? '');
    setVerificationNotes(q.verificationNotes ?? '');
    setOptions(structuredClone(q.options));
    setEditorOpen(true);
  };

  const toggleCorrect = (idx: number) => {
    setOptions((prev) =>
      prev.map((opt, i) => {
        if (questionType === 'mcq_single') {
          return { ...opt, isCorrect: i === idx };
        }
        return i === idx ? { ...opt, isCorrect: !opt.isCorrect } : opt;
      }),
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const cleanedOptions = options.map((o, idx) => ({
        ...o,
        optionExplanation: o.optionExplanation.trim() || undefined,
        sortOrder: idx,
      }));

      if (editingId) {
        await adminFetchJson(`/api/v1/admin/questions/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            questionType,
            domainSlug,
            topicSlug,
            conceptSlug: conceptSlug || null,
            difficulty,
            stem,
            scenarioContext: scenarioContext || null,
            explanation,
            sourceNote: sourceNote || null,
            verificationNotes: verificationNotes || null,
            options: cleanedOptions,
            action: 'save_draft',
          }),
        });
        setNotice('Saved question updates.');
      } else {
        await adminFetchJson('/api/v1/admin/questions', {
          method: 'POST',
          body: JSON.stringify({
            questionType,
            domainSlug,
            topicSlug,
            conceptSlug: conceptSlug || undefined,
            difficulty,
            stem,
            scenarioContext: scenarioContext || undefined,
            explanation,
            sourceNote: sourceNote || undefined,
            verificationNotes: verificationNotes || undefined,
            isOriginalPractice: true,
            options: cleanedOptions,
          }),
        });
        setNotice('Created new original practice question draft.');
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save question.');
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (
    q: StudioQuestionRecord,
    action: 'publish' | 'unpublish' | 'create_new_version' | 'submit_review',
  ) => {
    setError(null);
    setNotice(null);
    try {
      await adminFetchJson(`/api/v1/admin/questions/${q.questionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      await load();
      setNotice(`Question ${q.questionCode}: executed "${action}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setError(null);
    try {
      await adminFetchJson(`/api/v1/admin/questions/${pendingDelete.questionId}`, {
        method: 'DELETE',
      });
      setNotice(`Deleted question ${pendingDelete.questionCode}.`);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
      setPendingDelete(null);
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.stem.toLowerCase().includes(q) &&
        !item.questionCode.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, statusFilter]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-orange" aria-hidden="true" />
            <h1 className="font-heading text-2xl font-extrabold text-navy">
              Question Bank Studio
            </h1>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Author original CLF-C02 MCQ & MSQ questions, option-level explanations, and verification notes.
            Answer keys stay server-protected for learner attempts.
          </p>
        </div>

        <Button onClick={openNewModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Question
        </Button>
      </div>

      {error && (
        <Callout variant="error" title="Question Bank Error">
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
              label="Search Question Bank"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by code or question stem..."
            />
          </div>
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'draft', label: 'Draft' },
              { value: 'in_review', label: 'In review' },
              { value: 'published', label: 'Published' },
            ]}
          />
        </div>
      </Card>

      <div className="space-y-3">
        {filtered.map((q) => (
          <Card key={q.questionId}>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-navy">{q.questionCode}</span>
                  <Badge tone="navy">
                    {q.questionType === 'mcq_single' ? 'MCQ Single' : 'MSQ Multi-Select'}
                  </Badge>
                  <Badge tone="neutral">{q.difficulty}</Badge>
                  <EditorialStatusBadge status={q.status} />
                  <Badge tone="neutral">v{q.versionNumber}</Badge>
                </div>
                <p className="font-heading text-base font-bold text-navy">{q.stem}</p>
                <p className="text-xs text-ink-muted">
                  Domain: {q.domainSlug} • Correct keys:{' '}
                  {q.options
                    .filter((o) => o.isCorrect)
                    .map((o) => o.optionKey)
                    .join(', ')}
                </p>
              </div>

              <div className="flex flex-wrap shrink-0 items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPreviewItem(q)}>
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Preview
                </Button>
                {q.status === 'published' ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void runAction(q, 'create_new_version')}
                    >
                      New Draft Version
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void runAction(q, 'unpublish')}
                    >
                      Unpublish
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" size="sm" onClick={() => openEditModal(q)}>
                      Edit
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void runAction(q, 'publish')}
                    >
                      Publish
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${q.questionCode}`}
                  onClick={() => setPendingDelete(q)}
                >
                  <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create / Edit Question Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Edit Practice Question' : 'Author Original Practice Question'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Question Type"
              value={questionType}
              onChange={(e) => {
                const next = e.target.value as 'mcq_single' | 'msq_multiple';
                setQuestionType(next);
                if (next === 'mcq_single') {
                  setOptions((prev) => {
                    const firstCorrect = Math.max(0, prev.findIndex((o) => o.isCorrect));
                    return prev.map((o, i) => ({ ...o, isCorrect: i === firstCorrect }));
                  });
                }
              }}
              options={[
                { value: 'mcq_single', label: 'MCQ (Single Correct)' },
                { value: 'msq_multiple', label: 'MSQ (Multiple Correct)' },
              ]}
            />
            <Select
              label="Difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
              options={[
                { value: 'easy', label: 'Easy' },
                { value: 'medium', label: 'Medium' },
                { value: 'hard', label: 'Hard' },
              ]}
            />
            <Select
              label="CLF-C02 Domain"
              value={domainSlug}
              onChange={(e) => setDomainSlug(e.target.value)}
              options={[
                { value: 'cloud-concepts', label: 'Domain 1 — Cloud Concepts' },
                { value: 'security-and-compliance', label: 'Domain 2 — Security & Compliance' },
                { value: 'cloud-technology-and-services', label: 'Domain 3 — Technology & Services' },
                { value: 'billing-pricing-support', label: 'Domain 4 — Billing & Support' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Topic Slug"
              required
              value={topicSlug}
              onChange={(e) => setTopicSlug(e.target.value)}
            />
            <Input
              label="Concept Slug (optional)"
              value={conceptSlug}
              onChange={(e) => setConceptSlug(e.target.value)}
            />
          </div>

          <Textarea
            label="Question Stem"
            required
            value={stem}
            onChange={(e) => setStem(e.target.value)}
            placeholder="Write a clear original scenario or conceptual question..."
          />

          <Textarea
            label="Scenario Context (optional)"
            value={scenarioContext}
            onChange={(e) => setScenarioContext(e.target.value)}
          />

          <div className="space-y-3">
            <p className="text-sm font-semibold text-navy">
              Answer Options ({questionType === 'mcq_single' ? 'Select 1 correct' : 'Select all correct'})
            </p>
            {options.map((opt, idx) => (
              <div
                key={opt.optionKey}
                className="rounded-xl border border-border-subtle bg-canvas p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-navy cursor-pointer">
                    <input
                      type={questionType === 'mcq_single' ? 'radio' : 'checkbox'}
                      name="correct-option"
                      checked={opt.isCorrect}
                      onChange={() => toggleCorrect(idx)}
                      className="h-4 w-4 accent-orange"
                    />
                    Option {opt.optionKey} is correct
                  </label>
                </div>
                <Input
                  label={`Option ${opt.optionKey} Text`}
                  required
                  value={opt.optionText}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, optionText: e.target.value } : item,
                      ),
                    )
                  }
                />
                <Input
                  label={`Option ${opt.optionKey} Explanation`}
                  value={opt.optionExplanation}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, optionExplanation: e.target.value } : item,
                      ),
                    )
                  }
                  placeholder="Why this option is right or wrong..."
                />
              </div>
            ))}
          </div>

          <Textarea
            label="Overall Explanation"
            required
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain why the correct answer(s) satisfy AWS best practices."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Source Note"
              value={sourceNote}
              onChange={(e) => setSourceNote(e.target.value)}
            />
            <Input
              label="Verification Notes"
              value={verificationNotes}
              onChange={(e) => setVerificationNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Question
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={`Question Preview • ${previewItem?.questionCode ?? ''}`}
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="navy">{previewItem.questionType}</Badge>
              <Badge tone="neutral">{previewItem.difficulty}</Badge>
              <EditorialStatusBadge status={previewItem.status} />
            </div>
            {previewItem.scenarioContext && (
              <p className="rounded-lg bg-canvas p-3 text-sm text-ink-muted">
                {previewItem.scenarioContext}
              </p>
            )}
            <p className="font-heading text-lg font-bold text-navy">{previewItem.stem}</p>
            <ul className="space-y-2">
              {previewItem.options.map((o) => (
                <li
                  key={o.optionKey}
                  className={`rounded-lg border p-3 text-sm ${
                    o.isCorrect
                      ? 'border-success/40 bg-success/10 text-navy'
                      : 'border-border-subtle bg-canvas text-ink'
                  }`}
                >
                  <strong>{o.optionKey}.</strong> {o.optionText}
                  {o.optionExplanation && (
                    <p className="mt-1 text-xs text-ink-muted">{o.optionExplanation}</p>
                  )}
                </li>
              ))}
            </ul>
            <Callout variant="info" title="Explanation & Source">
              <p>{previewItem.explanation}</p>
              {previewItem.sourceNote && (
                <p className="mt-1 text-xs text-ink-muted">Source: {previewItem.sourceNote}</p>
              )}
            </Callout>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Practice Question"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Delete question <strong>{pendingDelete?.questionCode}</strong> permanently?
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
