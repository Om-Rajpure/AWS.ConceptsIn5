'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { Badge, LearningStatusBadge, type LearningStatus } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { HorizontalScrollRow } from '@/components/ui/HorizontalScrollRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  toggleBookmarkedConcept,
  toggleCompletedConcept,
  useLocalLearningState,
} from '@/lib/learning-state';
import { allCatalogConcepts } from '@/modules/learning/editorial-catalog';
import { buildCategoryGroups, getConceptStudyMeta } from '@/modules/learning/catalog-meta';
import { cn } from '@/lib/utils';

type ViewMode = 'grid' | 'list';
type SortKey = 'topic' | 'name' | 'recent' | 'progress';
type StatusFilter = 'all' | LearningStatus;
type DifficultyFilter = 'all' | 'beginner' | 'intermediate';

export function AllConceptsClient() {
  const searchParams = useSearchParams();
  const learningState = useLocalLearningState();

  const [query, setQuery] = React.useState(searchParams.get('q') ?? '');
  const [selectedCategory, setSelectedCategory] = React.useState(
    searchParams.get('category') ?? 'All',
  );
  const [difficulty, setDifficulty] = React.useState<DifficultyFilter>('all');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all');
  const [sortBy, setSortBy] = React.useState<SortKey>('topic');
  const [viewMode, setViewMode] = React.useState<ViewMode>('grid');

  const categoryGroups = React.useMemo(() => buildCategoryGroups(), []);
  const categoryNames = React.useMemo(
    () => ['All', ...categoryGroups.map((g) => g.name)],
    [categoryGroups],
  );

  const getStatusForSlug = React.useCallback(
    (slug: string): LearningStatus => {
      if (learningState.completedSlugs.includes(slug)) return 'completed';
      if (
        learningState.lastVisitedSlug === slug ||
        learningState.inProgressSlugs.includes(slug)
      ) {
        return 'in_progress';
      }
      return 'not_started';
    },
    [learningState.completedSlugs, learningState.inProgressSlugs, learningState.lastVisitedSlug],
  );

  const filteredConcepts = React.useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = allCatalogConcepts.filter((c) => {
      const meta = getConceptStudyMeta(c);
      if (selectedCategory !== 'All' && meta.topicGroup !== selectedCategory) return false;
      if (difficulty !== 'all' && c.difficulty !== difficulty) return false;
      const status = getStatusForSlug(c.slug);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (q) {
        const hay = [c.title, c.shortDescription, c.category, meta.topicGroup, ...c.keywords]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...matched].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'progress') {
      const rank = { in_progress: 0, not_started: 1, completed: 2 };
      return [...matched].sort(
        (a, b) => rank[getStatusForSlug(a.slug)] - rank[getStatusForSlug(b.slug)],
      );
    }
    if (sortBy === 'recent') {
      return [...matched].sort((a, b) => {
        if (learningState.lastVisitedSlug === a.slug) return -1;
        if (learningState.lastVisitedSlug === b.slug) return 1;
        const aIdx = learningState.inProgressSlugs.indexOf(a.slug);
        const bIdx = learningState.inProgressSlugs.indexOf(b.slug);
        if (aIdx === -1 && bIdx === -1) return 0;
        if (aIdx === -1) return 1;
        if (bIdx === -1) return -1;
        return aIdx - bIdx;
      });
    }
    return matched;
  }, [
    query,
    selectedCategory,
    difficulty,
    statusFilter,
    sortBy,
    getStatusForSlug,
    learningState.lastVisitedSlug,
    learningState.inProgressSlugs,
  ]);

  // Group filtered concepts cleanly by topic group when sortBy === 'topic'
  const groupedForDisplay = React.useMemo(() => {
    if (sortBy !== 'topic') {
      return [{ groupName: 'Filtered Results', concepts: filteredConcepts }];
    }
    const grouped = new Map<string, typeof filteredConcepts>();
    for (const c of filteredConcepts) {
      const meta = getConceptStudyMeta(c);
      const list = grouped.get(meta.topicGroup) ?? [];
      list.push(c);
      grouped.set(meta.topicGroup, list);
    }
    return Array.from(grouped.entries()).map(([groupName, concepts]) => ({
      groupName,
      concepts,
    }));
  }, [filteredConcepts, sortBy]);

  const completedTotal = allCatalogConcepts.filter((c) =>
    learningState.completedSlugs.includes(c.slug),
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header Hero */}
      <Card variant="warm" className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="orange">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Open Self-Paced Catalogue
            </Badge>
            <Badge tone="neutral">{allCatalogConcepts.length} AWS Concepts Available</Badge>
          </div>
          <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
            All AWS Concepts
          </h1>
          <p className="text-sm text-ink-muted sm:text-base">
            Every concept and practice topic is unlocked from day one. Browse by AWS topic, open
            any lesson in any order, or practise directly.
          </p>
        </div>

        <div className="shrink-0 rounded-xl border border-[#E9A66B]/40 bg-surface p-3.5 sm:min-w-[220px]">
          <ProgressBar
            value={
              allCatalogConcepts.length > 0
                ? Math.round((completedTotal / allCatalogConcepts.length) * 100)
                : 0
            }
            showValue
            label={`${completedTotal} / ${allCatalogConcepts.length} completed`}
          />
        </div>
      </Card>

      {/* Category Pills (horizontally scrollable single row) */}
      <HorizontalScrollRow
        ariaLabel="Concept categories"
        contentClassName="items-center gap-2"
      >
        <div role="tablist" aria-label="Filter concepts by AWS category" className="flex flex-nowrap items-center gap-2">
          {categoryNames.map((name) => {
            const active = selectedCategory === name;
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(name)}
                className={cn(
                  'shrink-0 whitespace-nowrap min-h-[40px] rounded-full border px-4 text-xs sm:text-sm font-heading font-semibold transition-all cursor-pointer',
                  active
                    ? 'border-orange bg-orange text-white shadow-xs'
                    : 'border-border-subtle bg-surface text-ink-muted hover:border-orange/45 hover:text-navy',
                )}
              >
                {name}
              </button>
            );
          })}
        </div>
      </HorizontalScrollRow>

      {/* Search, Filter & View Controls */}
      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search concepts, AWS services, keywords..."
              aria-label="Search concepts"
              className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-sm text-ink focus:border-orange focus:bg-surface"
            />
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyFilter)}
            className="min-h-[42px] rounded-xl border border-border-subtle bg-canvas px-3 text-sm text-ink md:col-span-2"
          >
            <option value="all">All difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
          </select>

          <select
            aria-label="Filter by completion status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="min-h-[42px] rounded-xl border border-border-subtle bg-canvas px-3 text-sm text-ink md:col-span-2"
          >
            <option value="all">All statuses</option>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            aria-label="Sort concepts"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="min-h-[42px] rounded-xl border border-border-subtle bg-canvas px-3 text-sm text-ink md:col-span-2"
          >
            <option value="topic">Topic order</option>
            <option value="name">Name (A–Z)</option>
            <option value="recent">Recently accessed</option>
            <option value="progress">Progress status</option>
          </select>

          <div className="flex items-center justify-end gap-1 md:col-span-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'inline-flex h-10 w-10 items-center justify-center rounded-lg border cursor-pointer',
                viewMode === 'grid'
                  ? 'border-orange bg-[#FFF3E8] text-orange'
                  : 'border-border-subtle bg-surface text-ink-muted hover:text-navy',
              )}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={cn(
                'inline-flex h-10 w-10 items-center justify-center rounded-lg border cursor-pointer',
                viewMode === 'list'
                  ? 'border-orange bg-[#FFF3E8] text-orange'
                  : 'border-border-subtle bg-surface text-ink-muted hover:text-navy',
              )}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </Card>

      {/* Concept Groups */}
      {filteredConcepts.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="font-heading text-lg font-bold text-navy">
            No matching concepts found
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Clear your search or reset category/status filters to view all {allCatalogConcepts.length}{' '}
            concepts.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery('');
              setSelectedCategory('All');
              setDifficulty('all');
              setStatusFilter('all');
            }}
          >
            Reset Filters
          </Button>
        </Card>
      ) : (
        <div className="space-y-8">
          {groupedForDisplay.map((group) => (
            <section key={group.groupName} className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                <h2 className="font-heading text-lg font-extrabold text-navy sm:text-xl">
                  {group.groupName}
                </h2>
                <Badge tone="neutral">{group.concepts.length}</Badge>
              </div>

              <div
                className={cn(
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'
                    : 'flex flex-col gap-3',
                )}
              >
                {group.concepts.map((concept) => {
                  const meta = getConceptStudyMeta(concept);
                  const status = getStatusForSlug(concept.slug);
                  const saved = learningState.bookmarkedSlugs.includes(concept.slug);
                  const completed = status === 'completed';
                  const inProgress = status === 'in_progress';
                  const progressPct = completed ? 100 : inProgress ? 45 : 0;

                  return (
                    <Card
                      key={concept.slug}
                      interactive
                      className={cn(
                        'flex flex-col justify-between gap-4',
                        completed && 'border-success/40 bg-[#F7FCF9]',
                        inProgress && 'border-orange/50 os7-warm-gradient',
                        viewMode === 'list' && 'md:flex-row md:items-center',
                      )}
                    >
                      <div className="min-w-0 space-y-2.5 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                                completed
                                  ? 'bg-success/15 text-success'
                                  : inProgress
                                    ? 'bg-orange/15 text-orange'
                                    : 'bg-canvas text-cloud-blue',
                              )}
                            >
                              <CategoryIcon iconKey={meta.iconKey} className="h-4 w-4" />
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone="neutral">{meta.topicGroup}</Badge>
                              <Badge tone="neutral" className="capitalize">
                                {concept.difficulty}
                              </Badge>
                            </div>
                          </div>

                          <LearningStatusBadge status={status} />
                        </div>

                        <div>
                          <h3 className="font-heading text-base font-extrabold text-navy sm:text-lg">
                            <Link
                              href={`/concepts/${concept.slug}`}
                              className="hover:text-orange transition-colors"
                            >
                              {concept.title}
                            </Link>
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-ink-muted line-clamp-2 sm:text-sm">
                            {concept.shortDescription}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />~
                            {meta.estimatedMinutes} min
                          </span>
                          {concept.readiness === 'editorial_draft' && (
                            <Badge tone="warning">Draft Starter</Badge>
                          )}
                        </div>

                        {progressPct > 0 && (
                          <ProgressBar
                            value={progressPct}
                            label={completed ? 'Mastered' : 'In progress'}
                          />
                        )}
                      </div>

                      <div
                        className={cn(
                          'flex flex-wrap items-center gap-2 border-t border-border-subtle/70 pt-3',
                          viewMode === 'list' &&
                            'md:border-t-0 md:pt-0 md:pl-4 md:border-l md:shrink-0',
                        )}
                      >
                        <Link
                          href={`/concepts/${concept.slug}`}
                          className={buttonClasses({ variant: 'primary', size: 'sm' })}
                        >
                          Learn
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          href={`/practice?concept=${concept.slug}`}
                          className={buttonClasses({ variant: 'outline', size: 'sm' })}
                        >
                          <Target className="h-3.5 w-3.5" aria-hidden="true" />
                          Practice
                        </Link>
                        <Button
                          variant={saved ? 'secondary' : 'ghost'}
                          size="sm"
                          aria-pressed={saved}
                          aria-label={saved ? `Unsave ${concept.title}` : `Save ${concept.title}`}
                          onClick={() => toggleBookmarkedConcept(concept.slug)}
                        >
                          <Bookmark
                            className={cn('h-3.5 w-3.5', saved && 'fill-current')}
                            aria-hidden="true"
                          />
                          {saved ? 'Saved' : 'Save'}
                        </Button>
                        <Button
                          variant={completed ? 'secondary' : 'ghost'}
                          size="sm"
                          aria-pressed={completed}
                          aria-label={
                            completed
                              ? `Unmark ${concept.title} complete`
                              : `Mark ${concept.title} complete`
                          }
                          onClick={() => toggleCompletedConcept(concept.slug)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
