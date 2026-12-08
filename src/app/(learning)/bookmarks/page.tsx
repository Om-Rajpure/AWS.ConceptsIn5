'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Trash2 } from 'lucide-react';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';
import {
  toggleBookmarkedConcept,
  toggleBookmarkedQuestion,
  useLocalLearningState,
} from '@/lib/learning-state';
import { allCatalogConcepts } from '@/modules/learning/editorial-catalog';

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

export default function BookmarksPage() {
  const { status: authStatus } = useSessionStatus();
  const localState = useLocalLearningState();

  const [serverBookmarks, setServerBookmarks] = React.useState<ServerBookmarkItem[]>([]);
  const [hasLoaded, setHasLoaded] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [previewQuestions, setPreviewQuestions] = React.useState<PreviewSafeQuestion[]>([]);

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
    if (authStatus === 'authenticated') return;
    if (!localQuestionIdsKey) {
      return;
    }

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
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-4">
        <SkeletonBlock className="h-10 w-56" />
        <SkeletonBlock className="h-24 w-full" />
        <SkeletonBlock className="h-24 w-full" />
      </div>
    );
  }

  if (authStatus === 'authenticated') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Saved Items
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Revisit bookmarked concepts and practice questions stored in your account.
            </p>
          </div>
          <Badge tone="success">Account Sync Active</Badge>
        </div>

        {error && (
          <StateNotice
            kind="error"
            title="Could not load saved items"
            description={error}
            actionLabel="Retry"
            onAction={() => void retryFetch()}
          />
        )}

        {!error && serverBookmarks.length === 0 ? (
          <StateNotice
            kind="empty"
            title="No saved bookmarks yet"
            description="Click Save on any concept lesson or practice question to keep it in your personal revision list."
            actionSlot={
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  href="/concepts/aws-global-infrastructure"
                  className={buttonClasses({ variant: 'primary' })}
                >
                  Open Global Infrastructure
                </Link>
                <Link href="/practice" className={buttonClasses({ variant: 'outline' })}>
                  Open Practice Arena
                </Link>
              </div>
            }
          />
        ) : null}

        {!error && serverBookmarks.length > 0 && (
          <div className="space-y-3">
            {serverBookmarks.map((item) => {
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
                        {item.safe_question?.difficulty && (
                          <Badge tone="neutral" className="capitalize">
                            {item.safe_question.difficulty}
                          </Badge>
                        )}
                      </div>
                      <h2 className="font-heading text-base font-bold text-navy sm:text-lg">
                        {title}
                      </h2>
                      {item.note && (
                        <p className="mt-1 text-sm text-ink-muted">{item.note}</p>
                      )}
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

  // Local browser preview fallback
  const savedConcepts = allCatalogConcepts.filter((c) =>
    localState.bookmarkedSlugs.includes(c.slug),
  );
  const visibleLocalQuestions = localState.bookmarkedQuestionIds.map((qId) => {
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
  });

  const totalLocal = savedConcepts.length + visibleLocalQuestions.length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
            Saved Items
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Revisit bookmarked concepts and practice questions for quick exam revision.
          </p>
        </div>
        <Badge tone="navy">Local Preview Sync</Badge>
      </div>

      {totalLocal === 0 ? (
        <StateNotice
          kind="empty"
          title="No saved bookmarks yet"
          description="Click Save on any concept lesson or practice question to keep it in your personal revision list."
          actionSlot={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/concepts/aws-global-infrastructure"
                className={buttonClasses({ variant: 'primary' })}
              >
                Open Global Infrastructure
              </Link>
              <Link href="/practice" className={buttonClasses({ variant: 'outline' })}>
                Open Practice Arena
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-3">
          {savedConcepts.map((concept) => (
            <Card key={concept.slug} className="p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone="navy">{concept.category}</Badge>
                    <Badge tone="neutral">{concept.sourceLectures}</Badge>
                  </div>
                  <h2 className="font-heading text-lg font-bold text-navy">{concept.title}</h2>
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

          {visibleLocalQuestions.map((q) => (
            <Card key={q.questionId} className="p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone="navy">{q.domainTitle}</Badge>
                    <Badge tone="neutral">Question</Badge>
                    <Badge tone="neutral" className="capitalize">
                      {q.difficulty}
                    </Badge>
                  </div>
                  <h2 className="font-heading text-base font-bold text-navy">{q.stem}</h2>
                  <p className="mt-1 text-xs text-ink-muted">{q.topicTitle}</p>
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
                    aria-label={`Remove saved question ${q.questionId}`}
                    onClick={() => toggleBookmarkedQuestion(q.questionId)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
