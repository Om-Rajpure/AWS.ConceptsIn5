'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Flag,
  Send,
  XCircle,
} from 'lucide-react';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { PracticeResultsView } from '@/components/practice/PracticeResultsView';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { HorizontalScrollRow } from '@/components/ui/HorizontalScrollRow';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';
import {
  toggleBookmarkedQuestion,
  useLocalLearningState,
} from '@/lib/learning-state';
import type {
  PracticeResultsDto,
  PracticeSessionStateDto,
  QuestionFeedbackDto,
} from '@/modules/practice/practice.types';
import { cn } from '@/lib/utils';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function PracticeSessionRunner({ sessionSlugOrId }: { sessionSlugOrId: string }) {
  const router = useRouter();
  const routerRef = React.useRef(router);
  React.useEffect(() => {
    routerRef.current = router;
  }, [router]);
  const { status: authStatus } = useSessionStatus();
  const localLearning = useLocalLearningState();

  const [session, setSession] = React.useState<PracticeSessionStateDto | null>(null);
  const [results, setResults] = React.useState<PracticeResultsDto | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [selections, setSelections] = React.useState<Record<string, string[]>>({});
  const [feedbackMap, setFeedbackMap] = React.useState<Record<string, QuestionFeedbackDto>>({});
  const [markedSet, setMarkedSet] = React.useState<Set<string>>(new Set());

  const [serverBookmarkIdByQId, setServerBookmarkIdByQId] = React.useState<Record<string, string>>(
    {},
  );

  const [checkingAnswer, setCheckingAnswer] = React.useState(false);
  const [submittingSession, setSubmittingSession] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [retryingIncorrect, setRetryingIncorrect] = React.useState(false);
  const [retryError, setRetryError] = React.useState<string | null>(null);

  const startedEpochRef = React.useRef<number | null>(null);

  // Sync question bookmarks when authenticated
  React.useEffect(() => {
    if (authStatus !== 'authenticated') return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/v1/me/bookmarks?limit=100', {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          data?: { items?: { id: string; target_type: string; question_id: string | null }[] };
        };
        const map: Record<string, string> = {};
        for (const item of json.data?.items ?? []) {
          if (item.target_type === 'question' && item.question_id) {
            map[item.question_id] = item.id;
          }
        }
        if (!cancelled) {
          setServerBookmarkIdByQId(map);
        }
      } catch {
        // Ignore non-critical bookmark fetch error
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authStatus]);

  // Load or bootstrap session from server
  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        if (sessionSlugOrId === 'clf-c02-shell-demo') {
          const createRes = await fetch('/api/v1/practice/sessions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Idempotency-Key': `demo-${Date.now()}`,
            },
            credentials: 'same-origin',
            body: JSON.stringify({
              sessionType: 'practice',
              selectionType: 'mixed',
              questionCount: 5,
              feedbackMode: 'immediate',
            }),
          });
          if (!createRes.ok) {
            throw new Error('Could not initialize CLF-C02 practice session.');
          }
          const created = (await createRes.json()) as { data?: PracticeSessionStateDto };
          if (!cancelled && created.data) {
            routerRef.current.replace(`/practice/${created.data.id}`);
          }
          return;
        }

        if (!UUID_REGEX.test(sessionSlugOrId)) {
          if (!cancelled) {
            setLoadError('Practice session identifier is invalid or no longer active.');
          }
          return;
        }

        const res = await fetch(`/api/v1/practice/sessions/${sessionSlugOrId}`, {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(errJson?.error?.message ?? 'Practice session not found.');
        }

        const json = (await res.json()) as { data?: PracticeSessionStateDto };
        const state = json.data;
        if (!state || cancelled) return;

        if (state.status === 'submitted') {
          const resSummary = await fetch(`/api/v1/practice/sessions/${sessionSlugOrId}/results`, {
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (resSummary.ok) {
            const rJson = (await resSummary.json()) as { data?: PracticeResultsDto };
            if (!cancelled && rJson.data) {
              setSession(state);
              setResults(rJson.data);
              return;
            }
          }
        }

        startedEpochRef.current = Date.now();
        setSession(state);
        setSelections(state.draftSelectionsByVersionId ?? {});
        setFeedbackMap(state.feedbackByVersionId ?? {});
        setMarkedSet(new Set(state.markedQuestionVersionIds ?? []));
        setLoadError(null);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load this practice session.',
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionSlugOrId]);

  const bookmarkedQuestionSet = React.useMemo(() => {
    if (authStatus === 'authenticated') {
      return new Set(Object.keys(serverBookmarkIdByQId));
    }
    return new Set(localLearning.bookmarkedQuestionIds);
  }, [authStatus, serverBookmarkIdByQId, localLearning.bookmarkedQuestionIds]);

  const handleToggleQuestionBookmark = async (questionId: string) => {
    if (authStatus !== 'authenticated') {
      toggleBookmarkedQuestion(questionId);
      return;
    }

    const existingBookmarkId = serverBookmarkIdByQId[questionId];
    if (existingBookmarkId) {
      const res = await fetch(`/api/v1/me/bookmarks/${existingBookmarkId}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (res.ok) {
        setServerBookmarkIdByQId((prev) => {
          const copy = { ...prev };
          delete copy[questionId];
          return copy;
        });
      }
    } else {
      const res = await fetch('/api/v1/me/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ targetType: 'question', questionId }),
      });
      if (res.ok) {
        const json = (await res.json()) as { data?: { id: string } };
        if (json.data?.id) {
          setServerBookmarkIdByQId((prev) => ({ ...prev, [questionId]: json.data!.id }));
        }
      }
    }
  };

  const handleRetryIncorrect = async () => {
    if (!results) return;
    setRetryingIncorrect(true);
    setRetryError(null);
    try {
      const res = await fetch('/api/v1/practice/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': crypto.randomUUID(),
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          sessionType: 'practice',
          selectionType: 'retry_incorrect',
          sourceSessionId: results.sessionId,
          feedbackMode: session?.feedbackMode ?? 'immediate',
        }),
      });
      const json = (await res.json()) as {
        data?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.id) {
        setRetryError(json.error?.message ?? 'Could not create incorrect-question retry.');
        return;
      }
      router.push(`/practice/${json.data.id}`);
    } catch {
      setRetryError('Network error while creating retry session.');
    } finally {
      setRetryingIncorrect(false);
    }
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <StateNotice
          kind="empty"
          title="Practice session unavailable"
          description={loadError}
          actionSlot={
            <Link href="/practice" className={buttonClasses({ variant: 'primary' })}>
              Back to Practice Arena
            </Link>
          }
        />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-5">
        <SkeletonBlock className="h-10 w-52" />
        <SkeletonBlock className="h-72 w-full" />
      </div>
    );
  }

  if (results) {
    return (
      <PracticeResultsView
        results={results}
        bookmarkedQuestionIds={bookmarkedQuestionSet}
        onToggleBookmark={(qId) => void handleToggleQuestionBookmark(qId)}
        onRetryIncorrect={() => void handleRetryIncorrect()}
        retrying={retryingIncorrect}
        retryError={retryError}
      />
    );
  }

  const question = session.questions?.[currentIndex];
  if (!question) return null;

  const qvId = question.questionVersionId;
  const selectedIds = selections[qvId] ?? [];
  const feedback = feedbackMap[qvId];
  const isGraded = Boolean(feedback);
  const isMarked = markedSet.has(qvId);
  const isBookmarked = bookmarkedQuestionSet.has(question.questionId);

  const persistDraftSelection = (
    targetQvId: string,
    nextIds: string[],
    nextMarked?: boolean,
  ) => {
    void fetch(`/api/v1/practice/sessions/${session.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        questionVersionId: targetQvId,
        selectedOptionIds: nextIds,
        markedForReview: nextMarked,
      }),
    });
  };

  const toggleOption = (optionId: string) => {
    if (isGraded) return;
    setActionError(null);
    let nextIds: string[];
    if (question.questionType === 'mcq_single') {
      nextIds = [optionId];
    } else {
      nextIds = selectedIds.includes(optionId)
        ? selectedIds.filter((id) => id !== optionId)
        : [...selectedIds, optionId];
    }
    setSelections((prev) => ({ ...prev, [qvId]: nextIds }));
    persistDraftSelection(qvId, nextIds);
  };

  const handleToggleMark = () => {
    const nextMarked = !isMarked;
    setMarkedSet((prev) => {
      const copy = new Set(prev);
      if (nextMarked) copy.add(qvId);
      else copy.delete(qvId);
      return copy;
    });
    persistDraftSelection(qvId, selectedIds, nextMarked);
  };

  const handleCheckAnswer = async () => {
    if (selectedIds.length === 0) return;
    setCheckingAnswer(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/v1/practice/sessions/${session.id}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `${qvId}-${selectedIds.slice().sort().join(',')}`,
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          questionVersionId: qvId,
          selectedOptionIds: selectedIds,
        }),
      });
      const json = (await res.json()) as {
        data?: QuestionFeedbackDto;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setActionError(json.error?.message ?? 'Could not grade response.');
        return;
      }
      setFeedbackMap((prev) => ({ ...prev, [qvId]: json.data! }));
    } catch {
      setActionError('Network error while grading response.');
    } finally {
      setCheckingAnswer(false);
    }
  };

  const handleSubmitFullSession = async () => {
    setSubmittingSession(true);
    setActionError(null);
    try {
      const answers = session.questions
        .filter((q) => !feedbackMap[q.questionVersionId])
        .map((q) => ({
          questionVersionId: q.questionVersionId,
          selectedOptionIds: selections[q.questionVersionId] ?? [],
        }));

      const durationSeconds = startedEpochRef.current
        ? Math.max(0, Math.round((Date.now() - startedEpochRef.current) / 1000))
        : undefined;

      const res = await fetch(`/api/v1/practice/sessions/${session.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `submit-${session.id}`,
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          finalize: true,
          answers,
          durationSeconds,
        }),
      });

      const json = (await res.json()) as {
        data?: PracticeResultsDto;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setActionError(json.error?.message ?? 'Could not finalize practice session.');
        setConfirmOpen(false);
        return;
      }
      setConfirmOpen(false);
      setResults(json.data);
    } catch {
      setActionError('Network error while submitting practice session.');
      setConfirmOpen(false);
    } finally {
      setSubmittingSession(false);
    }
  };

  const answeredCount = session.questions.filter(
    (q) =>
      (selections[q.questionVersionId]?.length ?? 0) > 0 ||
      Boolean(feedbackMap[q.questionVersionId]?.isAnswered),
  ).length;
  const unansweredCount = session.questions.length - answeredCount;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/practice" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Exit
        </Link>
        <div className="text-center">
          <p className="font-heading text-sm font-bold text-navy">
            Question {currentIndex + 1} of {session.questions.length}
          </p>
          <p className="text-[11px] text-ink-muted">{session.selectionLabel}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant={isMarked ? 'secondary' : 'outline'}
            size="sm"
            onClick={handleToggleMark}
            aria-pressed={isMarked}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isMarked ? 'Flagged' : 'Flag'}</span>
          </Button>
          <Button
            variant={isBookmarked ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => void handleToggleQuestionBookmark(question.questionId)}
            aria-pressed={isBookmarked}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
          </Button>
        </div>
      </div>

      {/* Question Navigator Strip */}
      <HorizontalScrollRow
        ariaLabel="Question navigator"
        fadeFromClass="from-surface"
        className="rounded-xl border border-border-subtle bg-surface p-2"
        contentClassName="items-center gap-1.5 pb-0"
      >
        <div role="navigation" aria-label="Question navigator" className="flex flex-nowrap items-center gap-1.5">
          {session.questions.map((q, idx) => {
            const fb = feedbackMap[q.questionVersionId];
            const hasAns = (selections[q.questionVersionId]?.length ?? 0) > 0;
            const isCurr = idx === currentIndex;
            const flagged = markedSet.has(q.questionVersionId);

            return (
              <button
                key={q.questionVersionId}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Jump to question ${idx + 1}${flagged ? ' (flagged)' : ''}`}
                aria-current={isCurr ? 'step' : undefined}
                className={cn(
                  'relative shrink-0 flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2 font-mono text-xs font-bold transition-colors cursor-pointer',
                  isCurr && 'ring-2 ring-orange ring-offset-1',
                  fb
                    ? fb.isCorrect
                      ? 'border-success bg-success/12 text-success'
                      : 'border-error bg-error/12 text-error'
                    : hasAns
                      ? 'border-cloud-blue bg-cloud-blue/10 text-cloud-blue'
                      : 'border-border-subtle bg-canvas text-ink-muted hover:text-navy',
                )}
              >
                {idx + 1}
                {flagged && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-warning"
                  />
                )}
              </button>
            );
          })}
        </div>
      </HorizontalScrollRow>

      <ProgressBar
        label={`${answeredCount} of ${session.questions.length} answered`}
        value={answeredCount}
        max={session.questions.length}
      />

      {/* Question Card */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone="navy">
            {question.questionType === 'mcq_single'
              ? 'MCQ — Select one'
              : 'MSQ — Select all that apply'}
          </Badge>
          <Badge tone="neutral" className="capitalize">
            {question.difficulty}
          </Badge>
          <Badge tone="neutral">{question.examDomainTag}</Badge>
          {question.editorialStatus === 'needs_aws_verification' && (
            <Badge tone="warning">Includes Draft/Evolving AWS Topic Note</Badge>
          )}
        </div>

        {question.scenarioContext && (
          <p className="mb-2 text-xs font-medium text-ink-muted">{question.scenarioContext}</p>
        )}

        <p className="text-base font-medium leading-relaxed text-navy sm:text-lg">
          {question.stem}
        </p>

        <fieldset className="mt-5 space-y-2.5" aria-label="Answer options">
          <legend className="sr-only">Choose your answer</legend>
          {question.options.map((opt) => {
            const isSelected = selectedIds.includes(opt.id);
            const revealedOpt = feedback?.options.find((o) => o.id === opt.id);
            const isExpected = Boolean(revealedOpt?.isCorrect);
            const inputType = question.questionType === 'mcq_single' ? 'radio' : 'checkbox';

            return (
              <label
                key={opt.id}
                className={cn(
                  'flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors',
                  !isGraded &&
                    (isSelected
                      ? 'border-orange bg-orange/5 text-navy'
                      : 'border-border-subtle bg-surface hover:border-cloud-blue/35'),
                  isGraded && isExpected && 'border-success bg-success/8 text-navy',
                  isGraded && isSelected && !isExpected && 'border-error bg-error/8 text-navy',
                  isGraded && 'cursor-default',
                )}
              >
                <input
                  type={inputType}
                  name={`q-${qvId}`}
                  checked={isSelected}
                  disabled={isGraded}
                  onChange={() => toggleOption(opt.id)}
                  className="mt-1 h-4 w-4 accent-orange"
                />
                <span className="flex-1">
                  <span className="mr-2 font-mono text-xs font-bold text-ink-muted">
                    {opt.key}.
                  </span>
                  {opt.text}
                  {isGraded && revealedOpt?.optionExplanation && (
                    <span className="mt-1 block text-xs text-ink-muted">
                      {revealedOpt.optionExplanation}
                    </span>
                  )}
                </span>
                {isGraded && isExpected && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Correct option" />
                )}
                {isGraded && isSelected && !isExpected && (
                  <XCircle className="h-4 w-4 shrink-0 text-error" aria-label="Incorrect selection" />
                )}
              </label>
            );
          })}
        </fieldset>

        {actionError && (
          <p role="alert" className="mt-3 text-xs font-medium text-error">
            {actionError}
          </p>
        )}

        <div
          data-testid="practice-action-bar"
          className="mt-6 flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>

            {session.feedbackMode === 'immediate' && !isGraded && (
              <Button
                variant="secondary"
                loading={checkingAnswer}
                disabled={selectedIds.length === 0}
                onClick={() => void handleCheckAnswer()}
              >
                Check Answer
              </Button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2.5 sm:justify-end">
            <Button
              variant="outline"
              className="border-[#E8E3DD] bg-surface text-ink hover:bg-canvas hover:border-orange/40"
              onClick={() => setConfirmOpen(true)}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Finish &amp; Submit
            </Button>

            <Button
              variant="primary"
              disabled={currentIndex >= session.questions.length - 1}
              title={
                currentIndex >= session.questions.length - 1
                  ? 'You are on the final question — click Finish & Submit to grade your session'
                  : 'Go to next question'
              }
              className="bg-[#C65D25] hover:bg-[#A94B1C] text-white font-bold shadow-sm px-5"
              onClick={() => {
                if (currentIndex < session.questions.length - 1) {
                  setCurrentIndex((i) => i + 1);
                }
              }}
            >
              Next
              <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {feedback && (
          <div className="mt-6">
            <Callout
              variant={feedback.isCorrect ? 'success' : 'warning'}
              title={feedback.isCorrect ? 'Correct Selection' : 'Review Explanation'}
            >
              <p>{feedback.explanation}</p>
              {feedback.sourceNote && (
                <p className="mt-2 text-xs text-ink-muted">{feedback.sourceNote}</p>
              )}
              {feedback.verificationNote && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-warning">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  AWS Verification Note: {feedback.verificationNote}
                </p>
              )}
            </Callout>
          </div>
        )}
      </Card>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit Practice Session?"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Once submitted, this practice attempt is graded on the server and locked as a permanent
            review record.
          </p>
          <div className="rounded-xl border border-border-subtle bg-canvas p-3 text-sm space-y-1">
            <p className="flex justify-between">
              <span className="text-ink-muted">Total Questions:</span>
              <span className="font-bold text-navy">{session.questions.length}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-ink-muted">Answered:</span>
              <span className="font-bold text-success">{answeredCount}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-ink-muted">Unanswered:</span>
              <span className="font-bold text-warning">{unansweredCount}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-ink-muted">Flagged for Review:</span>
              <span className="font-bold text-navy">{markedSet.size}</span>
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Keep Practising
            </Button>
            <Button
              variant="primary"
              loading={submittingSession}
              onClick={() => void handleSubmitFullSession()}
            >
              Confirm Submit
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
