'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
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
import { StateNotice } from '@/components/ui/StateNotice';
import { practiceQuestionsPreview } from '@/modules/shell-preview/data';
import { cn } from '@/lib/utils';

export default function PracticeSessionPage() {
  const params = useParams<{ setSlug: string }>();
  const setSlug = params.setSlug;

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [selections, setSelections] = React.useState<Record<string, string[]>>({});
  const [submittedIds, setSubmittedIds] = React.useState<Record<string, boolean>>({});
  const [bookmarkedIds, setBookmarkedIds] = React.useState<Record<string, boolean>>({});
  const [showResults, setShowResults] = React.useState(false);

  if (setSlug !== 'clf-c02-shell-demo') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <StateNotice
          kind="empty"
          title="Practice set not published yet"
          description="Question banks are authored and published through the Admin Studio in Phases 2 and 5."
          actionSlot={
            <Link href="/practice" className={buttonClasses({ variant: 'outline' })}>
              Back to Practice Arena
            </Link>
          }
        />
      </div>
    );
  }

  const questions = practiceQuestionsPreview;
  const question = questions[currentIndex];

  if (!question) {
    return null;
  }

  const selectedKeys = selections[question.id] ?? [];
  const isSubmitted = Boolean(submittedIds[question.id]);
  const isBookmarked = Boolean(bookmarkedIds[question.id]);

  const toggleOption = (key: string) => {
    if (isSubmitted) return;
    if (question.questionType === 'mcq_single') {
      setSelections((prev) => ({ ...prev, [question.id]: [key] }));
    } else {
      setSelections((prev) => {
        const current = prev[question.id] ?? [];
        const exists = current.includes(key);
        return {
          ...prev,
          [question.id]: exists ? current.filter((k) => k !== key) : [...current, key],
        };
      });
    }
  };

  const checkCorrect = (qId: string) => {
    const q = questions.find((item) => item.id === qId);
    if (!q) return false;
    const chosen = [...(selections[qId] ?? [])].sort();
    const expected = [...q.demoCorrectKeys].sort();
    return chosen.length === expected.length && chosen.every((v, i) => v === expected[i]);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelections({});
    setSubmittedIds({});
    setShowResults(false);
  };

  if (showResults) {
    const correctCount = questions.filter((q) => checkCorrect(q.id)).length;
    const answeredCount = questions.filter((q) => (selections[q.id]?.length ?? 0) > 0).length;
    const percent = Math.round((correctCount / questions.length) * 100);

    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-6">
        <Card>
          <Badge tone="warning">UI Shell Demo Results — Not Official AWS Scoring</Badge>
          <h1 className="mt-3 font-heading text-2xl font-extrabold text-navy sm:text-3xl">
            Practice Session Summary
          </h1>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-border-subtle bg-canvas p-3">
              <p className="text-xs text-ink-muted">Score</p>
              <p className="font-heading text-2xl font-extrabold text-navy">{percent}%</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-3">
              <p className="text-xs text-ink-muted">Correct</p>
              <p className="font-heading text-2xl font-extrabold text-success">{correctCount}</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-3">
              <p className="text-xs text-ink-muted">Incorrect</p>
              <p className="font-heading text-2xl font-extrabold text-error">
                {answeredCount - correctCount}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-3">
              <p className="text-xs text-ink-muted">Unanswered</p>
              <p className="font-heading text-2xl font-extrabold text-navy">
                {questions.length - answeredCount}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="primary" onClick={handleRestart}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retry Demo
            </Button>
            <Link href="/practice" className={buttonClasses({ variant: 'outline' })}>
              Back to Practice Arena
            </Link>
            <Link
              href="/concepts/aws-global-infrastructure-preview"
              className={buttonClasses({ variant: 'ghost' })}
            >
              Review Concept
            </Link>
          </div>
        </Card>

        <div className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-navy">Question Review</h2>
          {questions.map((q, idx) => {
            const ok = checkCorrect(q.id);
            return (
              <Card key={q.id}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading text-sm font-bold text-navy">
                    Question {idx + 1}
                  </span>
                  <Badge tone={ok ? 'success' : 'error'}>
                    {ok ? 'Correct' : 'Needs Review'}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-ink">{q.stem}</p>
                <p className="mt-3 text-xs font-semibold text-navy">
                  Your selection: {(selections[q.id] ?? []).join(', ') || 'None'} &bull; Expected:{' '}
                  {q.demoCorrectKeys.join(', ')}
                </p>
                <p className="mt-2 text-sm text-ink-muted">{q.demoExplanation}</p>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  const currentCorrect = isSubmitted && checkCorrect(question.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/practice" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Exit
        </Link>
        <span className="font-heading text-sm font-bold text-navy">
          Question {currentIndex + 1} of {questions.length}
        </span>
        <Button
          variant={isBookmarked ? 'secondary' : 'outline'}
          size="sm"
          onClick={() =>
            setBookmarkedIds((prev) => ({ ...prev, [question.id]: !prev[question.id] }))
          }
          aria-pressed={isBookmarked}
        >
          <Bookmark className="h-4 w-4" aria-hidden="true" />
          {isBookmarked ? 'Saved' : 'Save'}
        </Button>
      </div>

      <ProgressBar
        label="Session progress"
        value={currentIndex + 1}
        max={questions.length}
      />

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
          <Badge tone="warning">UI Shell Demo</Badge>
        </div>

        <p className="text-base font-medium leading-relaxed text-navy sm:text-lg">
          {question.stem}
        </p>

        <fieldset className="mt-5 space-y-2.5" aria-label="Answer options">
          <legend className="sr-only">Choose your answer</legend>
          {question.options.map((opt) => {
            const isSelected = selectedKeys.includes(opt.key);
            const isExpected = question.demoCorrectKeys.includes(opt.key);
            const inputType = question.questionType === 'mcq_single' ? 'radio' : 'checkbox';

            return (
              <label
                key={opt.id}
                className={cn(
                  'flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors',
                  !isSubmitted &&
                    (isSelected
                      ? 'border-orange bg-orange/5 text-navy'
                      : 'border-border-subtle bg-surface hover:border-cloud-blue/35'),
                  isSubmitted &&
                    isExpected &&
                    'border-success bg-success/8 text-navy',
                  isSubmitted &&
                    isSelected &&
                    !isExpected &&
                    'border-error bg-error/8 text-navy',
                  isSubmitted && 'cursor-default',
                )}
              >
                <input
                  type={inputType}
                  name={`q-${question.id}`}
                  checked={isSelected}
                  disabled={isSubmitted}
                  onChange={() => toggleOption(opt.key)}
                  className="mt-1 h-4 w-4 accent-orange"
                />
                <span className="flex-1">
                  <span className="mr-2 font-mono text-xs font-bold text-ink-muted">
                    {opt.key}.
                  </span>
                  {opt.text}
                </span>
                {isSubmitted && isExpected && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Correct option" />
                )}
                {isSubmitted && isSelected && !isExpected && (
                  <XCircle className="h-4 w-4 shrink-0 text-error" aria-label="Incorrect selection" />
                )}
              </label>
            );
          })}
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          >
            Previous
          </Button>

          {!isSubmitted ? (
            <Button
              variant="primary"
              disabled={selectedKeys.length === 0}
              onClick={() =>
                setSubmittedIds((prev) => ({ ...prev, [question.id]: true }))
              }
            >
              Submit Answer
            </Button>
          ) : currentIndex < questions.length - 1 ? (
            <Button
              variant="primary"
              onClick={() => setCurrentIndex((i) => i + 1)}
            >
              Next Question
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setShowResults(true)}>
              View Summary
            </Button>
          )}
        </div>

        {isSubmitted && (
          <div className="mt-6">
            <Callout
              variant={currentCorrect ? 'success' : 'warning'}
              title={currentCorrect ? 'Correct Selection' : 'Review Explanation'}
            >
              <p>{question.demoExplanation}</p>
            </Callout>
          </div>
        )}
      </Card>
    </div>
  );
}
