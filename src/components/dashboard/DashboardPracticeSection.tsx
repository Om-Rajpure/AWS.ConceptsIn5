'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, RotateCcw, Target } from 'lucide-react';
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
    return null;
  }

  return (
    <div className="space-y-6">
      {retryErr && (
        <p role="alert" className="text-xs font-medium text-error">
          {retryErr}
        </p>
      )}

      {/* Weak Topics & Recommended Revision */}
      {(analytics.weakTopics.length > 0 || analytics.recommendedRevisionConcepts.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="border-warning/35">
            <div className="flex items-center justify-between">
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
                Weak Topics
              </p>
              <Target className="h-4 w-4 text-orange" aria-hidden="true" />
            </div>
            <div className="mt-3 space-y-2.5">
              {analytics.weakTopics.map((wt) => (
                <div
                  key={wt.topicSlug}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas p-3"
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

          <Card>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-cloud-blue">
              Recommended Topics for Revision
            </p>
            <div className="mt-3 space-y-2.5">
              {analytics.recommendedRevisionConcepts.map((rec) => (
                <div
                  key={rec.conceptSlug}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy">{rec.conceptTitle}</p>
                    <p className="text-xs text-ink-muted">{rec.reason}</p>
                  </div>
                  <Link
                    href={`/concepts/${rec.conceptSlug}`}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-orange hover:underline"
                  >
                    Revise <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Recent Sessions + Incorrect Questions to Retry */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-navy">Recent Practice Sessions</h3>
            <Link href="/practice" className="text-xs font-semibold text-cloud-blue hover:underline">
              Practice Arena &rarr;
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {analytics.recentSessions.map((s) => (
              <div
                key={s.sessionId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone={s.scorePercent >= 70 ? 'success' : 'warning'}>
                      {s.scorePercent}%
                    </Badge>
                    <span className="truncate text-xs font-semibold text-navy">
                      {s.selectionLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {s.correctCount} correct &bull; {s.incorrectCount} incorrect ({s.questionCount}{' '}
                    total)
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/practice/${s.sessionId}`}
                    className={buttonClasses({ variant: 'ghost', size: 'sm' })}
                  >
                    Review
                  </Link>
                  {s.correctCount < s.questionCount && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={retryingId === s.sessionId}
                      onClick={() => void handleRetrySession(s.sessionId)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Retry
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {analytics.incorrectQuestionsToRetry.length > 0 && (
          <Card>
            <h3 className="font-heading text-base font-bold text-navy">
              Incorrect Questions to Retry
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Revisit missed questions or open the source lesson for deeper conceptual clarity.
            </p>
            <div className="mt-3 space-y-2.5">
              {analytics.incorrectQuestionsToRetry.map((q) => (
                <div
                  key={q.questionId}
                  className="rounded-lg border border-border-subtle bg-canvas p-3 text-xs"
                >
                  <p className="font-semibold text-navy line-clamp-2">{q.stem}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-muted">{q.domainTitle}</span>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/concepts/${q.conceptSlug}`}
                        className="font-semibold text-cloud-blue hover:underline"
                      >
                        Review Concept
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={retryingId === q.sessionId}
                        onClick={() => void handleRetrySession(q.sessionId)}
                      >
                        Retry Missed
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
