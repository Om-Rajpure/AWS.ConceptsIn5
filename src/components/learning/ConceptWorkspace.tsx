'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Lightbulb,
  ListTree,
  NotebookPen,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { SegmentedControl } from '@/components/ui/Tabs';
import { ContentBlockRenderer } from '@/components/learning/ContentBlockRenderer';
import { FlashcardDeck } from '@/components/learning/FlashcardDeck';
import { KnowledgeCheckpoint } from '@/components/learning/KnowledgeCheckpoint';
import { DiagramRenderer } from '@/components/diagrams/DiagramRenderer';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import {
  markConceptVisited,
  saveRevisionNote,
  toggleBookmarkedConcept,
  toggleCompletedConcept,
  toggleRevisionCompletedConcept,
  useLocalLearningState,
} from '@/lib/learning-state';
import { getConceptStudyMeta } from '@/modules/learning/catalog-meta';
import type { CatalogConcept } from '@/modules/learning/catalog.types';
import type { LearningMode } from '@/modules/shell-preview/types';
import { cn } from '@/lib/utils';

interface RelatedConceptSummary {
  slug: string;
  title: string;
  category: string;
  readiness: 'reviewed_ready' | 'editorial_draft';
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function ConceptWorkspace({
  concept,
  dataSource = 'catalog_fallback',
  relatedConcepts = [],
  nextConcept = null,
}: {
  concept: CatalogConcept;
  dataSource?: 'supabase' | 'catalog_fallback';
  relatedConcepts?: RelatedConceptSummary[];
  nextConcept?: { slug: string; title: string } | null;
}) {
  const [mode, setMode] = React.useState<LearningMode>('understand');
  const { status: authStatus } = useSessionStatus();
  const learningState = useLocalLearningState();
  const studyMeta = React.useMemo(() => getConceptStudyMeta(concept), [concept]);

  const useServerSync =
    authStatus === 'authenticated' &&
    dataSource === 'supabase' &&
    UUID_REGEX.test(concept.id);

  const [serverBookmarkId, setServerBookmarkId] = React.useState<string | null>(null);
  const [serverCompleted, setServerCompleted] = React.useState<boolean | null>(null);
  const [savingAction, setSavingAction] = React.useState(false);

  const bookmarked = useServerSync
    ? Boolean(serverBookmarkId)
    : learningState.bookmarkedSlugs.includes(concept.slug);
  const completed = useServerSync
    ? Boolean(serverCompleted)
    : learningState.completedSlugs.includes(concept.slug);
  const revisionCompleted = learningState.revisionCompletedSlugs.includes(concept.slug);

  const [mobileTocOpen, setMobileTocOpen] = React.useState(false);
  const [syncNotice, setSyncNotice] = React.useState<string | null>(null);
  const [insightsOpen, setInsightsOpen] = React.useState(false);
  const [activeKeyword, setActiveKeyword] = React.useState<string | null>(null);
  const [noteDraft, setNoteDraft] = React.useState('');

  React.useEffect(() => {
    if (!useServerSync) {
      markConceptVisited(concept.slug);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const [progressRes, bookmarksRes] = await Promise.all([
          fetch('/api/v1/me/progress', { credentials: 'same-origin', cache: 'no-store' }),
          fetch('/api/v1/me/bookmarks?limit=100', { credentials: 'same-origin', cache: 'no-store' }),
        ]);

        if (!cancelled && progressRes.ok) {
          const pJson = (await progressRes.json()) as {
            data?: { concepts?: { concept_id: string; status: string }[] };
          };
          const row = pJson.data?.concepts?.find((c) => c.concept_id === concept.id);
          setServerCompleted(row?.status === 'completed');
        }

        if (!cancelled && bookmarksRes.ok) {
          const bJson = (await bookmarksRes.json()) as {
            data?: { items?: { id: string; concept_id: string | null }[] };
          };
          const match = bJson.data?.items?.find((b) => b.concept_id === concept.id);
          setServerBookmarkId(match?.id ?? null);
        }

        await fetch(`/api/v1/me/progress/concepts/${concept.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ status: 'in_progress' }),
        });
      } catch {
        if (!cancelled) {
          setSyncNotice('Unable to sync lesson state right now. Your local session remains intact.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [concept.id, concept.slug, useServerSync]);

  const handleToggleBookmark = async () => {
    if (!useServerSync) {
      const next = toggleBookmarkedConcept(concept.slug);
      const nowSaved = next.bookmarkedSlugs.includes(concept.slug);
      setSyncNotice(
        nowSaved
          ? authStatus === 'authenticated'
            ? 'Saved in browser preview (this lesson is currently served from the local catalog).'
            : 'Saved locally in your browser. Account sync activates when signed in with Supabase.'
          : 'Removed from saved items.',
      );
      return;
    }

    setSavingAction(true);
    try {
      if (serverBookmarkId) {
        const res = await fetch(`/api/v1/me/bookmarks/${serverBookmarkId}`, {
          method: 'DELETE',
          credentials: 'same-origin',
        });
        if (!res.ok) throw new Error('Failed to remove bookmark.');
        setServerBookmarkId(null);
        setSyncNotice('Removed from your saved bookmarks.');
      } else {
        const res = await fetch('/api/v1/me/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ targetType: 'concept', conceptId: concept.id }),
        });
        if (!res.ok) throw new Error('Failed to save bookmark.');
        const json = (await res.json()) as { data?: { id: string } };
        setServerBookmarkId(json.data?.id ?? null);
        setSyncNotice('Saved to your account bookmarks.');
      }
    } catch {
      setSyncNotice('Could not update bookmark right now. Please try again.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleToggleComplete = async () => {
    if (!useServerSync) {
      const next = toggleCompletedConcept(concept.slug);
      const nowDone = next.completedSlugs.includes(concept.slug);
      setSyncNotice(
        nowDone
          ? authStatus === 'authenticated'
            ? 'Marked complete in browser preview (this lesson is currently served from the local catalog).'
            : 'Marked complete locally. Account sync activates when signed in with Supabase.'
          : 'Marked as in progress.',
      );
      return;
    }

    setSavingAction(true);
    const nextDone = !completed;
    try {
      const res = await fetch(`/api/v1/me/progress/concepts/${concept.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          status: nextDone ? 'completed' : 'in_progress',
          allowUncomplete: !nextDone,
        }),
      });
      if (!res.ok) throw new Error('Failed to update progress.');
      setServerCompleted(nextDone);
      setSyncNotice(
        nextDone
          ? 'Marked complete and synced to your account.'
          : 'Marked as in progress in your account.',
      );
    } catch {
      setSyncNotice('Could not update completion status right now. Please try again.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleSaveCustomNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    saveRevisionNote({
      title: `${concept.title} — Study Note`,
      conceptSlug: concept.slug,
      category: studyMeta.topicGroup,
      note: trimmed,
    });
    setNoteDraft('');
    setSyncNotice('Revision note saved to your Saved section.');
  };

  const visibleSections = React.useMemo(
    () =>
      concept.sections.filter(
        (sec) => sec.modeVisibility === 'both' || sec.modeVisibility === mode,
      ),
    [concept.sections, mode],
  );

  const hasEmbeddedDiagram = React.useMemo(
    () => visibleSections.some((sec) => sec.blocks.some((b) => b.blockType === 'diagram')),
    [visibleSections],
  );

  const isDraft = concept.readiness === 'editorial_draft';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* OS7 Concept Header Card */}
      <Card variant="warm" className="mb-7 space-y-5">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
          <Link href="/concepts" className="font-semibold hover:text-orange">
            All Concepts
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/concepts?category=${encodeURIComponent(studyMeta.topicGroup)}`}
            className="hover:text-orange"
          >
            {studyMeta.topicGroup}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-navy">{concept.title}</span>
        </nav>

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange/15 text-orange">
                <CategoryIcon iconKey={studyMeta.iconKey} className="h-4 w-4" />
              </span>
              <Badge tone="navy">{studyMeta.topicGroup}</Badge>
              <Badge tone="neutral" className="capitalize">
                {concept.difficulty}
              </Badge>
              <Badge tone="neutral">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {studyMeta.estimatedMinutes} min
              </Badge>
              {isDraft ? (
                <Badge tone="warning">Editorial Draft — Pending Review</Badge>
              ) : (
                <Badge tone="success">Reviewed Starter Content</Badge>
              )}
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              {concept.title}
            </h1>
            <p className="max-w-2xl text-sm text-ink-muted">{concept.shortDescription}</p>
          </div>

          <div className="flex flex-wrap shrink-0 items-center gap-2">
            <Button
              variant={bookmarked ? 'secondary' : 'outline'}
              size="sm"
              disabled={savingAction}
              onClick={handleToggleBookmark}
              aria-pressed={bookmarked}
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              {bookmarked ? 'Saved' : 'Save'}
            </Button>
            <Button
              variant={completed ? 'secondary' : 'primary'}
              size="sm"
              disabled={savingAction}
              onClick={handleToggleComplete}
              aria-pressed={completed}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {completed ? 'Completed' : 'Mark complete'}
            </Button>
          </div>
        </div>

        {syncNotice && (
          <p role="status" className="text-xs font-semibold text-orange">
            {syncNotice}
          </p>
        )}

        {/* Mode Switcher + Mobile TOC toggle */}
        <div className="flex flex-col gap-3 border-t border-[#E9A66B]/30 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <SegmentedControl
            ariaLabel="Learning mode"
            value={mode}
            onChange={setMode}
            options={[
              { id: 'understand', label: 'Understand Completely' },
              { id: 'revise', label: 'Revise for Exams' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/practice?concept=${concept.slug}`}
              className={buttonClasses({ variant: 'outline', size: 'sm' })}
            >
              <Target className="h-4 w-4 text-orange" aria-hidden="true" />
              Practice this concept
            </Link>

            <button
              type="button"
              onClick={() => setMobileTocOpen((o) => !o)}
              aria-expanded={mobileTocOpen}
              className="flex min-h-[40px] items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 text-sm font-heading font-semibold text-navy lg:hidden cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <ListTree className="h-4 w-4 text-orange" aria-hidden="true" />
                Contents ({visibleSections.length})
              </span>
              <ChevronDown
                className={cn('h-4 w-4 transition-transform', mobileTocOpen && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {mobileTocOpen && (
          <Card className="p-4 lg:hidden">
            <p className="mb-2 text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
              In this lesson
            </p>
            <ul className="space-y-1.5 text-sm">
              {visibleSections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.sectionKey}`}
                    onClick={() => setMobileTocOpen(false)}
                    className="block rounded-md px-2 py-1.5 text-ink hover:bg-canvas hover:text-navy"
                  >
                    {sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Card>

      {/* 3-Column Desktop Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[210px_minmax(0,1fr)_290px]">
        {/* Left TOC */}
        <aside aria-label="Lesson sections" className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
              {mode === 'understand' ? 'Lesson Outline' : 'Revision Outline'}
            </p>
            <ul className="space-y-1 border-l-2 border-border-subtle pl-3 text-sm">
              {visibleSections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.sectionKey}`}
                    className="block rounded-md py-1.5 text-ink-muted transition-colors hover:text-orange"
                  >
                    {sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Central Interactive Workspace */}
        <article className="mx-auto w-full max-w-[780px] space-y-7">
          {/* Audio Companion */}
          <Card variant="subtle" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange/10 text-orange">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-heading text-sm font-bold text-navy">
                  Audio Lesson Companion
                </p>
                <p className="text-xs text-ink-muted">
                  Pre-generated audio playback with transcript controls — planned for future rollout.
                </p>
              </div>
            </div>
            <Badge tone="upcoming">Upcoming</Badge>
          </Card>

          {/* Mode Lead Card */}
          <Card variant="featured">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-orange">
                {mode === 'understand' ? 'Deep Mental Model' : 'Quick Exam Revision'}
              </p>
              {mode === 'revise' && (
                <Button
                  variant={revisionCompleted ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => toggleRevisionCompletedConcept(concept.slug)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {revisionCompleted ? 'Revision Done' : 'Mark Revision Done'}
                </Button>
              )}
            </div>
            <p className="mt-2.5 text-base leading-relaxed text-ink">
              {mode === 'understand' ? concept.understandIntro : concept.revisionSummary}
            </p>

            {mode === 'revise' && (
              <div className="mt-5 space-y-5 border-t border-border-subtle pt-4">
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                      High-Value CLF-C02 Keywords
                    </p>
                    <span className="text-[11px] text-ink-muted">Click any keyword to focus</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {concept.keywords.map((kw) => {
                      const picked = activeKeyword === kw;
                      return (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => setActiveKeyword(picked ? null : kw)}
                          className={cn(
                            'inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                            picked
                              ? 'border-orange bg-orange text-white'
                              : 'border-border-subtle bg-canvas text-navy hover:border-orange/50',
                          )}
                        >
                          {kw}
                        </button>
                      );
                    })}
                  </div>
                  {activeKeyword && (
                    <div className="mt-3 rounded-xl border border-orange/30 bg-surface-warm p-3 text-xs text-navy">
                      <strong>Term Focus ({activeKeyword}):</strong> Spot{' '}
                      <code>{activeKeyword}</code> in CLF-C02 scenario stems as a primary clue tied
                      to {concept.title}.
                    </div>
                  )}
                </div>

                {concept.scenarioClues.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                      Exam Scenario Clues
                    </p>
                    <div className="space-y-2">
                      {concept.scenarioClues.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-border-subtle bg-canvas px-4 py-3 text-sm"
                        >
                          <p className="text-ink-muted">
                            <span className="font-semibold text-navy">If the scenario says:</span>{' '}
                            {item.clue}
                          </p>
                          <p className="mt-1 font-heading font-bold text-orange">
                            &rarr; {item.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {concept.memoryTricks.length > 0 && (
                  <Callout variant="exam-tip" title="Memory Aids">
                    <ul className="list-disc space-y-1 pl-4">
                      {concept.memoryTricks.map((trick, idx) => (
                        <li key={idx}>{trick}</li>
                      ))}
                    </ul>
                  </Callout>
                )}
              </div>
            )}
          </Card>

          {/* Interactive Flashcard Deck inside Revise Mode */}
          {mode === 'revise' && (
            <FlashcardDeck cards={studyMeta.flashcards} conceptTitle={concept.title} />
          )}

          {/* Save Custom Study Note inside Revise Mode */}
          {mode === 'revise' && (
            <Card variant="subtle">
              <form onSubmit={handleSaveCustomNote} className="space-y-3">
                <div className="flex items-center gap-2">
                  <NotebookPen className="h-4 w-4 text-orange" aria-hidden="true" />
                  <h3 className="font-heading text-sm font-bold text-navy">
                    Save Personal Revision Note
                  </h3>
                </div>
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={2}
                  placeholder={`Jot down a quick mnemonic or tricky distinction for ${concept.title}...`}
                  aria-label="Personal revision note"
                  className="w-full rounded-xl border border-border-subtle bg-surface p-3 text-sm text-ink placeholder:text-ink-muted"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="outline" size="sm" disabled={!noteDraft.trim()}>
                    Save to Saved Notes
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Automatic Visual Architecture Diagram Spotlight (if section doesn't already embed one) */}
          {mode === 'understand' && !hasEmbeddedDiagram && studyMeta.diagramId && (
            <DiagramRenderer
              diagramId={studyMeta.diagramId}
              title={`Interactive Visual Architecture: ${concept.title}`}
              caption="Click or switch scenarios inside this original diagram to reinforce how components interact."
            />
          )}

          {/* Sections & Typed Content Blocks */}
          {visibleSections.map((sec) => (
            <section key={sec.id} id={sec.sectionKey} className="scroll-mt-24 space-y-4">
              <div className="flex items-center gap-2 border-b border-border-subtle pb-2">
                <span className="h-2 w-2 rounded-full bg-orange" aria-hidden="true" />
                <h2 className="font-heading text-xl font-extrabold text-navy sm:text-2xl">
                  {sec.title}
                </h2>
              </div>
              <div className="space-y-4">
                {sec.blocks.map((block) => (
                  <ContentBlockRenderer key={block.id} block={block} />
                ))}
              </div>
            </section>
          ))}

          {/* Click-to-Reveal Practical Insights: AWS Use Cases & Common Mistakes */}
          {mode === 'understand' && (
            <Card variant="default" className="space-y-3">
              <button
                type="button"
                aria-expanded={insightsOpen}
                onClick={() => setInsightsOpen((o) => !o)}
                className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-orange" aria-hidden="true" />
                  <span className="font-heading text-base font-bold text-navy">
                    Practical Lens: Real-World AWS Use Cases &amp; Common Beginner Mistakes
                  </span>
                </div>
                <ChevronDown
                  className={cn('h-4 w-4 text-ink-muted transition-transform', insightsOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>

              {insightsOpen && (
                <div className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-4 md:grid-cols-2">
                  <div className="rounded-xl border border-success/25 bg-[#F7FCF9] p-4">
                    <p className="flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-success">
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                      AWS Use Cases
                    </p>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-sm text-ink">
                      {studyMeta.useCases.map((u, idx) => (
                        <li key={idx}>{u}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-warning/30 bg-surface-warm p-4">
                    <p className="flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-warning">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      Common Mistakes to Avoid
                    </p>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-sm text-ink">
                      {studyMeta.mistakes.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Mini Knowledge Checkpoint */}
          <KnowledgeCheckpoint
            question={studyMeta.checkpoint.question}
            options={studyMeta.checkpoint.options}
            correctIndex={studyMeta.checkpoint.correctIndex}
            explanation={studyMeta.checkpoint.explanation}
          />

          {/* Corrections / Clarifications Transparently Explained */}
          {concept.correctionsLog.length > 0 && (
            <Card className="border-warning/30 bg-warning/5">
              <h2 className="font-heading text-base font-bold text-navy">
                Corrections &amp; Clarifications from Reference Review
              </h2>
              <div className="mt-3 space-y-3 text-sm">
                {concept.correctionsLog.map((c, idx) => (
                  <div key={idx} className="border-b border-warning/20 pb-2.5 last:border-0 last:pb-0">
                    <p className="text-ink-muted">
                      <span className="font-semibold text-navy">Source context:</span> {c.originalIssue}
                    </p>
                    <p className="mt-1 text-ink">
                      <span className="font-semibold text-warning">Clarification:</span> {c.correction}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">Basis: {c.source}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {concept.verificationPending.length > 0 && (
            <Callout variant="warning" title="Items Pending Final Editorial Verification">
              <ul className="list-disc space-y-1 pl-4">
                {concept.verificationPending.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </Callout>
          )}

          {/* Bottom Progress Actions */}
          <div className="flex flex-col gap-3 border-t border-border-subtle pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Button variant={completed ? 'secondary' : 'primary'} onClick={handleToggleComplete}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {completed ? 'Completed' : 'Mark Concept Complete'}
              </Button>
              <Button variant="outline" onClick={handleToggleBookmark}>
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                {bookmarked ? 'Saved' : 'Bookmark'}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {nextConcept && (
                <Link
                  href={`/concepts/${nextConcept.slug}`}
                  className={buttonClasses({ variant: 'outline' })}
                >
                  Next: {nextConcept.title.split('(')[0]?.trim()}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <Link
                href={`/practice?concept=${concept.slug}`}
                className={buttonClasses({ variant: 'ghost' })}
              >
                Practise Questions
              </Link>
              <Link href="/labs" className={buttonClasses({ variant: 'ghost' })}>
                Hands-On Labs
              </Link>
            </div>
          </div>
        </article>

        {/* Right Related / References Panel */}
        <aside aria-label="Related concepts and references" className="space-y-5">
          {relatedConcepts.length > 0 && (
            <Card className="p-4">
              <h2 className="font-heading text-sm font-bold text-navy">Related Concepts</h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                {relatedConcepts.map((rel) => (
                  <li key={rel.slug}>
                    <Link
                      href={`/concepts/${rel.slug}`}
                      className="block rounded-xl border border-border-subtle bg-canvas p-3 transition-colors hover:border-orange/45 hover:bg-surface-warm"
                    >
                      <p className="font-heading font-semibold text-navy">{rel.title}</p>
                      <p className="text-xs text-ink-muted">
                        {rel.category} &bull;{' '}
                        {rel.readiness === 'reviewed_ready' ? 'Reviewed' : 'Editorial Draft'}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-4">
            <h2 className="font-heading text-sm font-bold text-navy">
              Editorial Provenance &amp; References
            </h2>
            <ul className="mt-3 space-y-3 text-xs text-ink-muted">
              {concept.references.map((ref, idx) => (
                <li key={idx} className="border-b border-border-subtle pb-2.5 last:border-0 last:pb-0">
                  <p className="font-semibold text-navy">{ref.label}</p>
                  <p className="mt-0.5 text-cloud-blue">{ref.type}</p>
                  <p className="mt-0.5">{ref.note}</p>
                  {ref.url && (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-1 inline-flex items-center gap-1 font-semibold text-orange hover:underline"
                    >
                      Official docs <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
