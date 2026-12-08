'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  ListTree,
  Volume2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/Tabs';
import { ContentBlockRenderer } from '@/components/learning/ContentBlockRenderer';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import {
  markConceptVisited,
  toggleBookmarkedConcept,
  toggleCompletedConcept,
  useLocalLearningState,
} from '@/lib/learning-state';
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

  const [mobileTocOpen, setMobileTocOpen] = React.useState(false);
  const [syncNotice, setSyncNotice] = React.useState<string | null>(null);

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

  const visibleSections = React.useMemo(
    () =>
      concept.sections.filter(
        (sec) => sec.modeVisibility === 'both' || sec.modeVisibility === mode,
      ),
    [concept.sections, mode],
  );

  const isDraft = concept.readiness === 'editorial_draft';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumbs & Title Header */}
      <div className="mb-6 border-b border-border-subtle pb-5">
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
          <Link href="/learn" className="hover:text-navy">
            Learning Paths
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/learn/aws-cloud-practitioner-clf-c02" className="hover:text-navy">
            CLF-C02
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/learn/aws-cloud-practitioner-clf-c02/${concept.topicSlug}`}
            className="hover:text-navy"
          >
            {concept.category}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-navy">{concept.title}</span>
        </nav>

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone="navy">{concept.category}</Badge>
              <Badge tone="neutral" className="capitalize">
                {concept.difficulty}
              </Badge>
              <Badge tone="neutral">{concept.sourceLectures}</Badge>
              {isDraft ? (
                <Badge tone="warning">Editorial Draft — Pending Review</Badge>
              ) : (
                <Badge tone="success">Reviewed Starter Content</Badge>
              )}
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              {concept.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
          <p role="status" className="mt-3 text-xs font-medium text-cloud-blue">
            {syncNotice}
          </p>
        )}

        {/* Mode Switcher + Mobile TOC toggle */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SegmentedControl
            ariaLabel="Learning mode"
            value={mode}
            onChange={setMode}
            options={[
              { id: 'understand', label: 'Understand Completely' },
              { id: 'revise', label: 'Revise for Exams' },
            ]}
          />

          <button
            type="button"
            onClick={() => setMobileTocOpen((o) => !o)}
            aria-expanded={mobileTocOpen}
            className="flex min-h-[44px] items-center justify-between rounded-xl border border-border-subtle bg-surface px-4 text-sm font-heading font-semibold text-navy lg:hidden cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ListTree className="h-4 w-4 text-orange" aria-hidden="true" />
              Contents ({visibleSections.length})
            </span>
            <ChevronDown
              className={cn('h-4 w-4 transition-transform', mobileTocOpen && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
        </div>

        {mobileTocOpen && (
          <Card className="mt-3 p-4 lg:hidden">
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
      </div>

      {/* 3-Column Desktop Layout: Left TOC | Central Reading Column | Right Context Panel */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[210px_minmax(0,1fr)_280px]">
        {/* Left TOC */}
        <aside aria-label="Lesson sections" className="hidden lg:block">
          <div className="sticky top-24">
            <p className="mb-3 text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
              {mode === 'understand' ? 'Lesson Outline' : 'Revision Outline'}
            </p>
            <ul className="space-y-1 border-l border-border-subtle pl-3 text-sm">
              {visibleSections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.sectionKey}`}
                    className="block rounded-md py-1.5 text-ink-muted hover:text-navy"
                  >
                    {sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Central Constrained Reading Column */}
        <article className="mx-auto w-full max-w-[760px] space-y-8">
          {/* Audio Learning Placeholder (Deferred per PRD/Master Guide) */}
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-canvas/80 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cloud-blue/10 text-cloud-blue">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-heading text-sm font-bold text-navy">
                  Audio Lesson Companion
                </p>
                <p className="text-xs text-ink-muted">
                  Pre-generated audio playback (no autoplay) — planned in Phase 6 if approved.
                </p>
              </div>
            </div>
            <Badge tone="upcoming">Upcoming</Badge>
          </Card>

          {/* Mode Lead Card */}
          <Card className="border-cloud-blue/20 bg-surface">
            <p className="text-xs font-heading font-bold uppercase tracking-wider text-orange">
              {mode === 'understand' ? 'Deep Mental Model' : 'Quick Exam Revision'}
            </p>
            <p className="mt-2 text-base leading-relaxed text-ink">
              {mode === 'understand' ? concept.understandIntro : concept.revisionSummary}
            </p>

            {mode === 'revise' && (
              <div className="mt-5 space-y-5 border-t border-border-subtle pt-4">
                <div>
                  <p className="mb-2 text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
                    High-Value CLF-C02 Keywords
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {concept.keywords.map((kw) => (
                      <Badge key={kw} tone="navy">
                        {kw}
                      </Badge>
                    ))}
                  </div>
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
                          className="rounded-lg border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm"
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

          {/* Sections & Typed Content Blocks */}
          {visibleSections.map((sec) => (
            <section
              key={sec.id}
              id={sec.sectionKey}
              className="scroll-mt-24 space-y-4"
            >
              <h2 className="font-heading text-xl font-bold text-navy sm:text-2xl">
                {sec.title}
              </h2>
              <div className="space-y-4">
                {sec.blocks.map((block) => (
                  <ContentBlockRenderer key={block.id} block={block} />
                ))}
              </div>
            </section>
          ))}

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
              <Button
                variant={completed ? 'secondary' : 'primary'}
                onClick={handleToggleComplete}
              >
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
              <Link
                href="/labs"
                className={buttonClasses({ variant: 'ghost' })}
              >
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
                      className="block rounded-lg border border-border-subtle bg-canvas p-2.5 hover:border-cloud-blue/35"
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
