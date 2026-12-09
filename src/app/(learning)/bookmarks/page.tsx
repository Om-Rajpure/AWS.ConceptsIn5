'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ExternalLink,
  HelpCircle,
  NotebookPen,
  Search,
  Trash2,
} from 'lucide-react';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HorizontalScrollRow } from '@/components/ui/HorizontalScrollRow';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';
import {
  removeSavedNote,
  toggleBookmarkedConcept,
  toggleBookmarkedQuestion,
  useLocalLearningState,
} from '@/lib/learning-state';
import { allCatalogConcepts } from '@/modules/learning/editorial-catalog';
import { cn } from '@/lib/utils';

type SavedSectionFilter = 'all' | 'concepts' | 'questions' | 'notes' | 'resources';

interface ServerBookmarkItem {
  id: string;
  target_type: 'concept' | 'question';
  concept_id: string | null;
  question_id: string | null;
  note: string | null;
  created_at: string;
  concepts?: {
    id: string;
    slug: string;
    title: string;
    category: string | null;
  } | null;
  safe_question?: {
    question_id: string;
    stem: string;
    question_type: string;
    difficulty: string;
    exam_domain_tag: string | null;
  } | null;
}

interface PreviewSafeQuestion {
  questionId: string;
  stem: string;
  questionType: string;
  difficulty: string;
  domainTitle: string;
  topicTitle: string;
}

const KEY_COMPARISONS_AND_RESOURCES = [
  {
    id: 'comp-iaas-paas-saas',
    title: 'IaaS vs PaaS vs SaaS Responsibility Matrix',
    category: 'Cloud Fundamentals',
    description: 'Interactive responsibility stack comparing EC2, Elastic Beanstalk, and hosted SaaS.',
    href: '/concepts/cloud-fundamentals-and-service-models',
  },
  {
    id: 'comp-multi-az-region',
    title: 'Multi-AZ vs Multi-Region & Edge Locations',
    category: 'Global Infrastructure',
    description: 'High availability within a Region vs global disaster recovery and Edge caching.',
    href: '/concepts/aws-global-infrastructure',
  },
  {
    id: 'comp-pricing-tools',
    title: 'Pricing Calculator vs Cost Explorer vs AWS Budgets',
    category: 'Billing & Pricing',
    description: 'Pre-deployment estimates, historical spend trends, and budget threshold alerts.',
    href: '/concepts/aws-pricing-and-billing-basics',
  },
  {
    id: 'comp-iam-identity',
    title: 'IAM Users vs Groups vs Roles vs Policies',
    category: 'Security & Governance',
    description: 'Authentication, Authorization, Explicit Deny precedence, and STS temporary credentials.',
    href: '/concepts/aws-iam-access-management',
  },
];

export default function BookmarksPage() {
  const { status: authStatus } = useSessionStatus();
  const localState = useLocalLearningState();

  const [serverBookmarks, setServerBookmarks] = React.useState<ServerBookmarkItem[]>([]);
  const [hasLoaded, setHasLoaded] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [previewQuestions, setPreviewQuestions] = React.useState<PreviewSafeQuestion[]>([]);

  const [sectionFilter, setSectionFilter] = React.useState<SavedSectionFilter>('all');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [searchQuery, setSearchQuery] = React.useState('');

  const loadFromServer = React.useCallback(async () => {
    const response = await fetch('/api/v1/me/bookmarks?limit=100', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error('Failed to load bookmarks.');
    }
    const json = (await response.json()) as {
      data?: { items?: ServerBookmarkItem[] };
    };
    return json.data?.items ?? [];
  }, []);

  const retryFetch = React.useCallback(async () => {
    setHasLoaded(false);
    setError(null);
    try {
      const items = await loadFromServer();
      setServerBookmarks(items);
      setHasLoaded(true);
    } catch {
      setError('Unable to load your saved bookmarks right now.');
    }
  }, [loadFromServer]);

  React.useEffect(() => {
    if (authStatus !== 'authenticated') return;

    let cancelled = false;
    void (async () => {
      try {
        const items = await loadFromServer();
        if (!cancelled) {
          setServerBookmarks(items);
          setError(null);
          setHasLoaded(true);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load your saved bookmarks right now.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authStatus, loadFromServer]);

  const localQuestionIdsKey = localState.bookmarkedQuestionIds.join(',');
  React.useEffect(() => {
    if (authStatus === 'authenticated' || !localQuestionIdsKey) return;

    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(
          `/api/v1/practice/questions?ids=${encodeURIComponent(localQuestionIdsKey)}`,
          { cache: 'no-store' },
        );
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as { data?: { items?: PreviewSafeQuestion[] } };
        if (!cancelled) {
          setPreviewQuestions(json.data?.items ?? []);
        }
      } catch {
        // Ignore network error on preview question enrichment
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authStatus, localQuestionIdsKey]);

  const handleDeleteServerBookmark = async (bookmarkId: string) => {
    setDeletingId(bookmarkId);
    setError(null);
    try {
      const res = await fetch(`/api/v1/me/bookmarks/${bookmarkId}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!res.ok) {
        throw new Error('Failed to remove bookmark.');
      }
      setServerBookmarks((prev) => prev.filter((item) => item.id !== bookmarkId));
    } catch {
      setError('Could not remove that bookmark right now. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  if (authStatus === 'loading' || (authStatus === 'authenticated' && !hasLoaded && !error)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-4">
        <SkeletonBlock className="h-12 w-64" />
        <SkeletonBlock className="h-28 w-full" />
        <SkeletonBlock className="h-28 w-full" />
      </div>
    );
  }

  const q = searchQuery.trim().toLowerCase();

  if (authStatus === 'authenticated') {
    const visibleServer = serverBookmarks.filter((item) => {
      if (sectionFilter === 'concepts' && item.target_type !== 'concept') return false;
      if (sectionFilter === 'questions' && item.target_type !== 'question') return false;
      if (sectionFilter === 'notes' || sectionFilter === 'resources') return false;

      const cat =
        item.target_type === 'question'
          ? (item.safe_question?.exam_domain_tag ?? 'Practice Question')
          : (item.concepts?.category ?? 'AWS');
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;

      if (q) {
        const text =
          (item.target_type === 'question' ? item.safe_question?.stem : item.concepts?.title) ?? '';
        if (!text.toLowerCase().includes(q) && !cat.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const serverCategories = Array.from(
      new Set(
        serverBookmarks.map((item) =>
          item.target_type === 'question'
            ? (item.safe_question?.exam_domain_tag ?? 'Practice Question')
            : (item.concepts?.category ?? 'AWS'),
        ),
      ),
    );

    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <Card variant="warm" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Saved Items
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Organize bookmarked concepts, practice questions, revision notes, and comparisons.
            </p>
          </div>
          <Badge tone="success">Account Sync Active</Badge>
        </Card>

        {error && (
          <StateNotice
            kind="error"
            title="Could not load saved items"
            description={error}
            actionLabel="Retry"
            onAction={() => void retryFetch()}
          />
        )}

        {!error && serverBookmarks.length > 0 && (
          <Card>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved concepts or questions..."
                  aria-label="Search saved items"
                  className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-sm text-ink"
                />
              </div>
              <select
                aria-label="Filter saved items by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[42px] rounded-xl border border-border-subtle bg-canvas px-3 text-sm text-ink"
              >
                <option value="all">All categories</option>
                {serverCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </Card>
        )}

        {!error && visibleServer.length === 0 ? (
          <StateNotice
            kind="empty"
            title={serverBookmarks.length === 0 ? 'No saved bookmarks yet' : 'No saved bookmarks match'}
            description="Click Save on any concept lesson or practice question to keep it in your personal revision library."
            actionSlot={
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/concepts" className={buttonClasses({ variant: 'primary' })}>
                  Browse All Concepts
                </Link>
                <Link href="/practice" className={buttonClasses({ variant: 'outline' })}>
                  Open Practice Arena
                </Link>
              </div>
            }
          />
        ) : (
          <div className="space-y-3">
            {visibleServer.map((item) => {
              const isQuestion = item.target_type === 'question';
              const title = isQuestion
                ? (item.safe_question?.stem ?? 'Saved Practice Question')
                : (item.concepts?.title ?? 'Saved Concept');
              const slug = item.concepts?.slug;
              const category = isQuestion
                ? (item.safe_question?.exam_domain_tag ?? 'Practice Question')
                : (item.concepts?.category ?? 'AWS');

              return (
                <Card key={item.id} className="p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="mb-1.5 flex items-center gap-2">
                        <Badge tone="navy">{category}</Badge>
                        <Badge tone="neutral" className="capitalize">
                          {item.target_type}
                        </Badge>
                      </div>
                      <h2 className="font-heading text-base font-bold text-navy sm:text-lg">
                        {title}
                      </h2>
                      {item.note && <p className="mt-1 text-sm text-ink-muted">{item.note}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {slug && (
                        <Link
                          href={`/concepts/${slug}`}
                          className={buttonClasses({ variant: 'primary', size: 'sm' })}
                        >
                          Open
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                      {isQuestion && (
                        <Link
                          href="/practice"
                          className={buttonClasses({ variant: 'outline', size: 'sm' })}
                        >
                          Practice
                        </Link>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={deletingId === item.id}
                        aria-label={`Remove ${title} from saved items`}
                        onClick={() => void handleDeleteServerBookmark(item.id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Local browser preview mode with Concepts, Questions, Notes & Key Comparisons
  const savedConcepts = allCatalogConcepts.filter((c) => {
    if (!localState.bookmarkedSlugs.includes(c.slug)) return false;
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
    if (
      q &&
      !c.title.toLowerCase().includes(q) &&
      !c.shortDescription.toLowerCase().includes(q) &&
      !c.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const visibleLocalQuestions = localState.bookmarkedQuestionIds
    .map((qId) => {
      const found = previewQuestions.find((pq) => pq.questionId === qId);
      return (
        found ?? {
          questionId: qId,
          stem: 'Saved CLF-C02 Practice Question',
          questionType: 'practice',
          difficulty: 'medium',
          domainTitle: 'CLF-C02 Practice',
          topicTitle: 'Practice Arena',
        }
      );
    })
    .filter((item) => {
      if (categoryFilter !== 'all' && item.domainTitle !== categoryFilter) return false;
      if (q && !item.stem.toLowerCase().includes(q) && !item.domainTitle.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

  const visibleNotes = localState.savedNotes.filter((n) => {
    if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
    if (q && !n.title.toLowerCase().includes(q) && !n.note.toLowerCase().includes(q)) return false;
    return true;
  });

  const visibleResources = KEY_COMPARISONS_AND_RESOURCES.filter((r) => {
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (q && !r.title.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const allLocalCategories = Array.from(
    new Set([
      ...allCatalogConcepts
        .filter((c) => localState.bookmarkedSlugs.includes(c.slug))
        .map((c) => c.category),
      ...localState.savedNotes.map((n) => n.category),
      ...KEY_COMPARISONS_AND_RESOURCES.map((r) => r.category),
    ]),
  );

  const showConcepts = sectionFilter === 'all' || sectionFilter === 'concepts';
  const showQuestions = sectionFilter === 'all' || sectionFilter === 'questions';
  const showNotes = sectionFilter === 'all' || sectionFilter === 'notes';
  const showResources = sectionFilter === 'all' || sectionFilter === 'resources';

  const hasAnySavedUserItems =
    localState.bookmarkedSlugs.length > 0 ||
    localState.bookmarkedQuestionIds.length > 0 ||
    localState.savedNotes.length > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <Card variant="warm" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-orange" aria-hidden="true" />
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Saved Items
            </h1>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Organize saved concepts, bookmarked questions, personal revision notes, and high-yield
            comparisons.
          </p>
        </div>
        <Badge tone="navy">Local Preview Sync</Badge>
      </Card>

      {/* Filter Tabs + Search + Category Select */}
      <div className="space-y-3">
        <HorizontalScrollRow ariaLabel="Saved item filter tabs" contentClassName="items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Saved' },
              { id: 'concepts', label: `Concepts (${localState.bookmarkedSlugs.length})` },
              { id: 'questions', label: `Questions (${localState.bookmarkedQuestionIds.length})` },
              { id: 'notes', label: `Revision Notes (${localState.savedNotes.length})` },
              { id: 'resources', label: 'Comparisons & Resources' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionFilter(tab.id)}
              className={cn(
                'shrink-0 whitespace-nowrap min-h-[38px] rounded-full border px-3.5 text-xs font-heading font-semibold transition-colors cursor-pointer',
                sectionFilter === tab.id
                  ? 'border-orange bg-orange text-white'
                  : 'border-border-subtle bg-surface text-ink-muted hover:border-orange/45 hover:text-navy',
              )}
            >
              {tab.label}
            </button>
          ))}
        </HorizontalScrollRow>

        <Card>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved concepts, questions, notes..."
                aria-label="Search saved items"
                className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-sm text-ink"
              />
            </div>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-border-subtle bg-canvas px-3 text-sm text-ink"
            >
              <option value="all">All categories</option>
              {allLocalCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </Card>
      </div>

      {!hasAnySavedUserItems && sectionFilter !== 'resources' && (
        <StateNotice
          kind="empty"
          title="No saved bookmarks yet"
          description="Click Save on any concept lesson or practice question—or save a personal note inside Revise for Exams—to build your study vault."
          actionSlot={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/concepts" className={buttonClasses({ variant: 'primary' })}>
                Browse All Concepts
              </Link>
              <Link href="/practice" className={buttonClasses({ variant: 'outline' })}>
                Open Practice Arena
              </Link>
            </div>
          }
        />
      )}

      {/* Saved Concepts */}
      {showConcepts && savedConcepts.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-navy">
            <BookOpen className="h-4 w-4 text-orange" aria-hidden="true" />
            Saved Concepts ({savedConcepts.length})
          </h2>
          {savedConcepts.map((concept) => (
            <Card key={concept.slug} interactive className="p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone="navy">{concept.category}</Badge>
                    <Badge tone="neutral" className="capitalize">
                      {concept.difficulty}
                    </Badge>
                  </div>
                  <h3 className="font-heading text-lg font-bold text-navy">{concept.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{concept.shortDescription}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/concepts/${concept.slug}`}
                    className={buttonClasses({ variant: 'primary', size: 'sm' })}
                  >
                    Open
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Remove ${concept.title} from saved items`}
                    onClick={() => toggleBookmarkedConcept(concept.slug)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </section>
      )}

      {/* Saved Questions */}
      {showQuestions && visibleLocalQuestions.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-navy">
            <HelpCircle className="h-4 w-4 text-orange" aria-hidden="true" />
            Bookmarked Questions ({visibleLocalQuestions.length})
          </h2>
          {visibleLocalQuestions.map((qItem) => (
            <Card key={qItem.questionId} className="p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone="navy">{qItem.domainTitle}</Badge>
                    <Badge tone="neutral">Question</Badge>
                    <Badge tone="neutral" className="capitalize">
                      {qItem.difficulty}
                    </Badge>
                  </div>
                  <h3 className="font-heading text-base font-bold text-navy">{qItem.stem}</h3>
                  <p className="mt-1 text-xs text-ink-muted">{qItem.topicTitle}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href="/practice"
                    className={buttonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    Practice
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Remove saved question ${qItem.questionId}`}
                    onClick={() => toggleBookmarkedQuestion(qItem.questionId)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </section>
      )}

      {/* Personal Revision Notes */}
      {showNotes && visibleNotes.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-navy">
            <NotebookPen className="h-4 w-4 text-orange" aria-hidden="true" />
            Saved Revision Notes ({visibleNotes.length})
          </h2>
          {visibleNotes.map((note) => (
            <Card key={note.id} variant="warm" className="p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <Badge tone="orange">{note.category}</Badge>
                  <h3 className="mt-1.5 font-heading text-base font-bold text-navy">{note.title}</h3>
                  <p className="mt-1 text-sm text-ink">{note.note}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/concepts/${note.conceptSlug}`}
                    className={buttonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    Open Lesson
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete note ${note.title}`}
                    onClick={() => removeSavedNote(note.id)}
                  >
                    <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </section>
      )}

      {/* Key Comparisons & Learning Resources */}
      {showResources && (
        <section className="space-y-3 pt-2">
          <h2 className="font-heading text-base font-bold text-navy">
            Quick Reference Comparisons &amp; Learning Resources
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleResources.map((res) => (
              <Card key={res.id} variant="subtle" interactive className="flex flex-col justify-between gap-3 p-4">
                <div>
                  <Badge tone="neutral">{res.category}</Badge>
                  <h3 className="mt-2 font-heading text-sm font-bold text-navy">{res.title}</h3>
                  <p className="mt-1 text-xs text-ink-muted">{res.description}</p>
                </div>
                <Link
                  href={res.href}
                  className="inline-flex items-center gap-1 text-xs font-heading font-bold text-orange hover:underline"
                >
                  Open Comparison
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
