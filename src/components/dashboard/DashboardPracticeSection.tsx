'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, RotateCcw, Target, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { PracticeAnalyticsDto } from '@/modules/practice/practice.types';

export function DashboardPracticeSection({
  analytics,
}: {
  analytics: PracticeAnalyticsDto | null;
}) {
  const router = useRouter();
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [retryErr, setRetryErr] = React.useState<string | null>(null);

  const handleRetrySession = async (sessionId: string) => {
    setRetryingId(sessionId);
    setRetryErr(null);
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
          sourceSessionId: sessionId,
          feedbackMode: 'immediate',
        }),
      });
      const json = (await res.json()) as {
        data?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.id) {
        setRetryErr(json.error?.message ?? 'Could not create retry session.');
        return;
      }
      router.push(`/practice/${json.data.id}`);
    } catch {
      setRetryErr('Network error while starting retry.');
    } finally {
      setRetryingId(null);
    }
  };

  if (!analytics || analytics.submittedSessionsCount === 0) {
    return (
      <Card variant="warm" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="orange">Practice Overview</Badge>
            <span className="text-xs font-semibold text-ink-muted">CLF-C02 Question Bank</span>
          </div>
          <h3 className="mt-2 font-heading text-lg font-extrabold text-navy">
            Ready for your first practice session?
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            Practise any category or individual concept independently—with explanations for every
            correct and distractor option.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/practice" className={buttonClasses({ variant: 'primary', size: 'md' })}>
            Open Practice Arena
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Card>
    );
  }

  const totalIncorrect = analytics.incorrectCount;
  const latestRetryableSession = analytics.recentSessions.find(
    (s) => s.correctCount < s.questionCount,
  );

  return (
    <div className="space-y-5">
      {retryErr && (
        <p role="alert" className="text-xs font-medium text-error">
          {retryErr}
        </p>
      )}

      {/* Compact Practice Summary Banner */}
      <Card variant="default">
        <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange">
              Practice Performance
            </p>
            <h3 className="mt-0.5 font-heading text-lg font-bold text-navy">
              Recent CLF-C02 Practice Summary
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {latestRetryableSession && (
              <Button
                variant="outline"
                size="sm"
                loading={retryingId === latestRetryableSession.sessionId}
                onClick={() => void handleRetrySession(latestRetryableSession.sessionId)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry Incorrect Questions
              </Button>
            )}
            <Link href="/practice" className={buttonClasses({ variant: 'primary', size: 'sm' })}>
              Open Practice Arena
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border-subtle bg-canvas p-3">
            <p className="text-xs text-ink-muted">Attempted</p>
            <p className="mt-1 font-heading text-xl font-extrabold text-navy">
              {analytics.questionsAttemptedCount}
            </p>
          </div>
          <div className="rounded-xl border border-success/25 bg-success/5 p-3">
            <p className="flex items-center gap-1 text-xs text-success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Correct
            </p>
            <p className="mt-1 font-heading text-xl font-extrabold text-success">
              {analytics.correctCount}
            </p>
          </div>
          <div className="rounded-xl border border-error/25 bg-error/5 p-3">
            <p className="flex items-center gap-1 text-xs text-error">
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Incorrect
            </p>
            <p className="mt-1 font-heading text-xl font-extrabold text-error">
              {totalIncorrect}
            </p>
          </div>
          <div className="rounded-xl border border-orange/25 bg-surface-warm p-3">
            <p className="text-xs text-ink-muted">Accuracy</p>
            <p className="mt-1 font-heading text-xl font-extrabold text-orange">
              {analytics.overallAccuracyPercent !== null
                ? `${analytics.overallAccuracyPercent}%`
                : '—'}
            </p>
          </div>
        </div>
      </Card>

      {/* Weak Topics & Recent Sessions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {analytics.weakTopics.length > 0 && (
          <Card variant="subtle" className="border-warning/35">
            <div className="flex items-center justify-between">
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
                Weak Topics to Strengthen
              </p>
              <Target className="h-4 w-4 text-orange" aria-hidden="true" />
            </div>
            <div className="mt-3 space-y-2.5">
              {analytics.weakTopics.map((wt) => (
                <div
                  key={wt.topicSlug}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy">{wt.topicTitle}</p>
                    <p className="text-xs text-ink-muted">
                      {wt.accuracyPercent}% ({wt.correctCount}/{wt.attemptedCount} answered)
                    </p>
                  </div>
                  <Link
                    href={`/practice?topic=${wt.topicSlug}`}
                    className={buttonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    Practise
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-heading text-base font-bold text-navy">Recent Sessions</h4>
            <Link
              href="/practice"
              className="text-xs font-heading font-semibold text-orange hover:underline"
            >
              Custom Practice &rarr;
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {analytics.recentSessions.slice(0, 3).map((sess) => {
              const hasWrong = sess.correctCount < sess.questionCount;
              return (
                <div
                  key={sess.sessionId}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-canvas p-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-navy">
                        {sess.selectionLabel}
                      </span>
                      <Badge
                        tone={
                          sess.scorePercent >= 70
                            ? 'success'
                            : sess.scorePercent >= 50
                              ? 'warning'
                              : 'error'
                        }
                      >
                        {sess.scorePercent}%
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {sess.correctCount}/{sess.questionCount} correct
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/practice/${sess.sessionId}`}
                      className={buttonClasses({ variant: 'outline', size: 'sm' })}
                    >
                      Review
                    </Link>
                    {hasWrong && (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={retryingId === sess.sessionId}
                        onClick={() => void handleRetrySession(sess.sessionId)}
                      >
                        Retry Wrong
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
