'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SegmentedControl } from '@/components/ui/Tabs';
import type { PracticeResultsDto } from '@/modules/practice/practice.types';
import { cn } from '@/lib/utils';

type ReviewFilter = 'all' | 'incorrect';

export function PracticeResultsView({
  results,
  bookmarkedQuestionIds,
  onToggleBookmark,
  onRetryIncorrect,
  retrying,
  retryError,
}: {
  results: PracticeResultsDto;
  bookmarkedQuestionIds: ReadonlySet<string>;
  onToggleBookmark: (questionId: string) => void;
  onRetryIncorrect: () => void;
  retrying: boolean;
  retryError: string | null;
}) {
  const [filter, setFilter] = React.useState<ReviewFilter>('all');

  const missedCount = results.incorrectCount + results.unansweredCount;
  const visibleItems = React.useMemo(() => {
    if (filter === 'incorrect') {
      return results.items.filter((item) => !item.feedback.isCorrect);
    }
    return results.items;
  }, [filter, results.items]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={results.scorePercent >= 70 ? 'success' : 'warning'}>
            Server-Graded Practice Summary
          </Badge>
          <span className="text-xs text-ink-muted">{results.selectionLabel}</span>
        </div>

        <h1 className="mt-3 font-heading text-2xl font-extrabold text-navy sm:text-3xl">
          Practice Results: {results.scorePercent}%
        </h1>

        <p className="mt-2 text-xs text-ink-muted">{results.scoreDisclaimer}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border-subtle bg-canvas p-3">
            <p className="text-xs text-ink-muted">Score</p>
            <p className="font-heading text-2xl font-extrabold text-navy">
              {results.scorePercent}%
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-canvas p-3">
            <p className="text-xs text-ink-muted">Correct</p>
            <p className="font-heading text-2xl font-extrabold text-success">
              {results.correctCount}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-canvas p-3">
            <p className="text-xs text-ink-muted">Incorrect</p>
            <p className="font-heading text-2xl font-extrabold text-error">
              {results.incorrectCount}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-canvas p-3">
            <p className="text-xs text-ink-muted">Unanswered</p>
            <p className="font-heading text-2xl font-extrabold text-navy">
              {results.unansweredCount}
            </p>
          </div>
        </div>

        {retryError && (
          <p role="alert" className="mt-3 text-xs font-medium text-error">
            {retryError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {missedCount > 0 && (
            <Button variant="primary" loading={retrying} onClick={onRetryIncorrect}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retry {missedCount} Missed Question{missedCount === 1 ? '' : 's'}
            </Button>
          )}
          <Link href="/practice" className={buttonClasses({ variant: 'outline' })}>
            New Practice Session
          </Link>
          <Link href="/dashboard" className={buttonClasses({ variant: 'ghost' })}>
            Learner Dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Card>

      {/* Domain & Topic Breakdown */}
      {(results.domainBreakdown.length > 0 || results.topicBreakdown.length > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-navy">
              Domain Breakdown
            </h2>
            <div className="mt-3 space-y-3">
              {results.domainBreakdown.map((d) => (
                <ProgressBar
                  key={d.domainSlug}
                  label={`${d.domainTitle} (${d.correct}/${d.total})`}
                  value={d.correct}
                  max={d.total}
                  showValue
                />
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-navy">
              Topics &amp; Revision Links
            </h2>
            <div className="mt-3 space-y-2.5">
              {results.topicBreakdown.map((t) => (
                <div
                  key={t.topicSlug}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy">{t.topicTitle}</p>
                    <p className="text-ink-muted">
                      {t.correct}/{t.total} ({t.accuracyPercent}%)
                    </p>
                  </div>
                  <Link
                    href={`/concepts/${t.conceptSlug}`}
                    className="shrink-0 font-semibold text-orange hover:underline"
                  >
                    Revise &rarr;
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Question Review List */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-heading text-lg font-bold text-navy">
            Question-by-Question Explanations
          </h2>
          <SegmentedControl
            ariaLabel="Filter reviewed questions"
            value={filter}
            onChange={setFilter}
            options={[
              { id: 'all', label: `All (${results.items.length})` },
              { id: 'incorrect', label: `Needs Review (${missedCount})` },
            ]}
          />
        </div>

        {visibleItems.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="font-heading text-base font-bold text-navy">
              No incorrect or unanswered questions in this session.
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Switch back to All Questions to review explanations or start a harder topic drill.
            </p>
          </Card>
        ) : (
          visibleItems.map(({ question, feedback }) => {
            const origIndex = results.items.findIndex(
              (i) => i.question.questionVersionId === question.questionVersionId,
            );
            const isSaved = bookmarkedQuestionIds.has(question.questionId);
            const selectedSet = new Set(feedback.selectedOptionIds);

            return (
              <Card key={question.questionVersionId} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-sm font-bold text-navy">
                      Question {origIndex + 1}
                    </span>
                    <Badge
                      tone={
                        !feedback.isAnswered
                          ? 'neutral'
                          : feedback.isCorrect
                            ? 'success'
                            : 'error'
                      }
                    >
                      {!feedback.isAnswered
                        ? 'Unanswered'
                        : feedback.isCorrect
                          ? 'Correct'
                          : 'Incorrect'}
                    </Badge>
                    <Badge tone="navy">{question.examDomainTag}</Badge>
                  </div>

                  <Button
                    variant={isSaved ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => onToggleBookmark(question.questionId)}
                    aria-pressed={isSaved}
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    {isSaved ? 'Saved' : 'Save Question'}
                  </Button>
                </div>

                <p className="text-sm font-medium leading-relaxed text-navy sm:text-base">
                  {question.stem}
                </p>

                <div className="space-y-2">
                  {feedback.options.map((opt) => {
                    const wasSelected = selectedSet.has(opt.id);
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          'rounded-lg border p-3 text-xs sm:text-sm',
                          opt.isCorrect
                            ? 'border-success/50 bg-success/6'
                            : wasSelected
                              ? 'border-error/50 bg-error/6'
                              : 'border-border-subtle bg-canvas/60',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-navy">
                            <span className="mr-1.5 font-mono font-bold">{opt.key}.</span>
                            {opt.text}
                          </p>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {wasSelected && (
                              <Badge tone={opt.isCorrect ? 'success' : 'error'}>Your Choice</Badge>
                            )}
                            {opt.isCorrect ? (
                              <CheckCircle2
                                className="h-4 w-4 text-success"
                                aria-label="Correct option"
                              />
                            ) : wasSelected ? (
                              <XCircle
                                className="h-4 w-4 text-error"
                                aria-label="Incorrect choice"
                              />
                            ) : null}
                          </div>
                        </div>
                        {opt.optionExplanation && (
                          <p className="mt-1.5 text-xs text-ink-muted">{opt.optionExplanation}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <Callout
                  variant={feedback.isCorrect ? 'success' : 'info'}
                  title="Concept Explanation"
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

                <div className="flex justify-end">
                  <Link
                    href={`/concepts/${question.conceptSlug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cloud-blue hover:underline"
                  >
                    Open related lesson <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
