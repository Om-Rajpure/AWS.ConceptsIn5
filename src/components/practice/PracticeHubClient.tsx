'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { BrandedLoadingIndicator } from '@/components/ui/BrandLogo';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { HorizontalScrollRow } from '@/components/ui/HorizontalScrollRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';
import { SegmentedControl } from '@/components/ui/Tabs';
import type {
  PracticeAnalyticsDto,
  PracticeAvailabilityDto,
  PracticeFeedbackMode,
} from '@/modules/practice/practice.types';

type SelectionScope = 'mixed' | 'domain' | 'topic' | 'concept' | 'path';
type DifficultyChoice = 'all' | 'easy' | 'medium' | 'hard';
type QuestionTypeChoice = 'all' | 'mcq_single' | 'msq_multiple';

export function PracticeHubClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialScope: SelectionScope = searchParams.get('concept')
    ? 'concept'
    : searchParams.get('topic')
      ? 'topic'
      : searchParams.get('domain')
        ? 'domain'
        : searchParams.get('path')
          ? 'path'
          : 'mixed';

  const [scope, setScope] = React.useState<SelectionScope>(initialScope);
  const [selectedPath, setSelectedPath] = React.useState(
    searchParams.get('path') ?? 'aws-cloud-practitioner-clf-c02',
  );
  const [selectedDomain, setSelectedDomain] = React.useState(
    searchParams.get('domain') ?? 'cloud-concepts',
  );
  const [selectedTopic, setSelectedTopic] = React.useState(
    searchParams.get('topic') ?? 'cloud-computing-foundations',
  );
  const [selectedConcept, setSelectedConcept] = React.useState(
    searchParams.get('concept') ?? 'aws-global-infrastructure',
  );
  const [difficulty, setDifficulty] = React.useState<DifficultyChoice>('all');
  const [questionType, setQuestionType] = React.useState<QuestionTypeChoice>('all');
  const [questionCount, setQuestionCount] = React.useState<number>(10);
  const [feedbackMode, setFeedbackMode] = React.useState<PracticeFeedbackMode>('immediate');

  const [availability, setAvailability] = React.useState<PracticeAvailabilityDto | null>(null);
  const [analytics, setAnalytics] = React.useState<PracticeAnalyticsDto | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const fetchHubData = React.useCallback(async () => {
    const [availRes, analyticsRes] = await Promise.all([
      fetch('/api/v1/practice/availability', { cache: 'no-store' }),
      fetch('/api/v1/practice/analytics', { credentials: 'same-origin', cache: 'no-store' }),
    ]);

    if (!availRes.ok) {
      throw new Error('Could not load practice availability.');
    }
    const availJson = (await availRes.json()) as { data?: PracticeAvailabilityDto };
    const analyticsJson = analyticsRes.ok
      ? ((await analyticsRes.json()) as { data?: PracticeAnalyticsDto })
      : null;

    return {
      availability: availJson.data ?? null,
      analytics: analyticsJson?.data ?? null,
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchHubData();
        if (!cancelled) {
          setAvailability(res.availability);
          setAnalytics(res.analytics);
          setLoadError(null);
        }
      } catch {
        if (!cancelled) {
          setLoadError('Unable to load Practice Arena configuration right now.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fetchHubData]);

  const matchedAvailableCount = React.useMemo(() => {
    if (!availability) return 0;
    if (scope === 'mixed') return availability.totalQuestions;
    if (scope === 'path') {
      return availability.paths.find((p) => p.slug === selectedPath)?.questionCount ?? 0;
    }
    if (scope === 'domain') {
      return availability.domains.find((d) => d.slug === selectedDomain)?.questionCount ?? 0;
    }
    if (scope === 'topic') {
      return availability.topics.find((t) => t.slug === selectedTopic)?.questionCount ?? 0;
    }
    if (scope === 'concept') {
      return availability.concepts.find((c) => c.slug === selectedConcept)?.questionCount ?? 0;
    }
    return 0;
  }, [availability, scope, selectedPath, selectedDomain, selectedTopic, selectedConcept]);

  const handleStartSession = async () => {
    setStarting(true);
    setActionError(null);
    try {
      const payload = {
        sessionType: 'practice' as const,
        selectionType: scope,
        pathSlug: scope === 'path' ? selectedPath : undefined,
        domainSlug: scope === 'domain' ? selectedDomain : undefined,
        topicSlug: scope === 'topic' ? selectedTopic : undefined,
        conceptSlug: scope === 'concept' ? selectedConcept : undefined,
        difficulty,
        ...(questionType !== 'all' ? { questionType } : {}),
        questionCount,
        feedbackMode,
      };

      const res = await fetch('/api/v1/practice/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': crypto.randomUUID(),
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        data?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.id) {
        setActionError(
          json.error?.message ?? 'Could not create practice session. Check your filters.',
        );
        return;
      }
      router.push(`/practice/${json.data.id}`);
    } catch {
      setActionError('Network error while starting your practice session.');
    } finally {
      setStarting(false);
    }
  };

  const handleRetryIncorrect = async (sourceSessionId: string) => {
    setRetryingId(sourceSessionId);
    setActionError(null);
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
          sourceSessionId,
          feedbackMode,
        }),
      });
      const json = (await res.json()) as {
        data?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.id) {
        setActionError(json.error?.message ?? 'Could not start retry session.');
        return;
      }
      router.push(`/practice/${json.data.id}`);
    } catch {
      setActionError('Network error starting incorrect-question retry.');
    } finally {
      setRetryingId(null);
    }
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <StateNotice
          kind="error"
          title="Practice Arena Unavailable"
          description={loadError}
          actionLabel="Retry"
          onAction={() => {
            setLoadError(null);
            void fetchHubData()
              .then((res) => {
                setAvailability(res.availability);
                setAnalytics(res.analytics);
              })
              .catch(() => setLoadError('Unable to load Practice Arena right now.'));
          }}
        />
      </div>
    );
  }

  if (!availability) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <BrandedLoadingIndicator label="Loading Practice Arena..." />
        <SkeletonBlock className="h-14 w-64" />
        <SkeletonBlock className="h-44 w-full" />
        <SkeletonBlock className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Practice Arena
            </h1>
            <Badge tone="orange">CLF-C02 Question Bank ({availability.totalQuestions} Questions)</Badge>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
            Server-graded MCQ &amp; MSQ practice by path, CLF-C02 domain, topic, concept, or mixed
            drill.
          </p>
        </div>
        <Badge tone="upcoming" className="self-start sm:self-center">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Timed Mock Exams Deferred
        </Badge>
      </div>

      <Callout variant="info" title="Original Practice Material Notice">
        <p>
          All practice questions are original ConceptsIn5 learning exercises aligned with AWS CLF-C02
          exam objectives and official documentation—not official AWS exam questions, and scores do
          not predict or guarantee exam outcomes.
        </p>
      </Callout>

      {/* Builder Card */}
      <Card variant="featured" className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-lg font-bold text-navy">Configure Practice Session</h2>
            <p className="text-xs text-ink-muted">
              Answer keys and explanations stay hidden on the server until you check an item or
              submit.
            </p>
          </div>
          <Badge tone="navy">{matchedAvailableCount} matching question(s)</Badge>
        </div>

        <HorizontalScrollRow
          ariaLabel="Practice configuration scope tabs"
          fadeFromClass="from-surface"
        >
          <SegmentedControl
            ariaLabel="Practice selection scope"
            value={scope}
            onChange={setScope}
            options={[
              { id: 'mixed', label: 'Mixed CLF-C02' },
              { id: 'domain', label: 'By Domain' },
              { id: 'topic', label: 'By Topic' },
              { id: 'concept', label: 'By Concept' },
              { id: 'path', label: 'By Path' },
            ]}
          />
        </HorizontalScrollRow>

        {scope === 'path' && (
          <div className="space-y-2">
            <label htmlFor="practice-path-select" className="block text-xs font-bold uppercase tracking-wider text-navy">
              Certification Path
            </label>
            <select
              id="practice-path-select"
              value={selectedPath}
              onChange={(e) => setSelectedPath(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              {availability.paths.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.title} ({p.certificationCode}) — {p.questionCount} questions
                </option>
              ))}
            </select>
          </div>
        )}

        {scope === 'domain' && (
          <div className="space-y-2">
            <label htmlFor="practice-domain-select" className="block text-xs font-bold uppercase tracking-wider text-navy">
              CLF-C02 Domain
            </label>
            <select
              id="practice-domain-select"
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              {availability.domains.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.title} ({d.examWeight}) — {d.questionCount} questions
                </option>
              ))}
            </select>
          </div>
        )}

        {scope === 'topic' && (
          <div className="space-y-2">
            <label htmlFor="practice-topic-select" className="block text-xs font-bold uppercase tracking-wider text-navy">
              Curriculum Topic
            </label>
            <select
              id="practice-topic-select"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              {availability.topics.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.title} — {t.questionCount} questions
                </option>
              ))}
            </select>
          </div>
        )}

        {scope === 'concept' && (
          <div className="space-y-2">
            <label htmlFor="practice-concept-select" className="block text-xs font-bold uppercase tracking-wider text-navy">
              Individual Concept
            </label>
            <select
              id="practice-concept-select"
              value={selectedConcept}
              onChange={(e) => setSelectedConcept(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              {availability.concepts.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title} — {c.questionCount} questions
                </option>
              ))}
            </select>
          </div>
        )}

        {matchedAvailableCount === 0 ? (
          <StateNotice
            kind="empty"
            title="No published practice questions for this selection yet"
            description="Choose AWS Cloud Practitioner (CLF-C02) or switch scope above to launch an active practice session."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="practice-count-select" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy">
                Question Count
              </label>
              <select
                id="practice-count-select"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
              >
                {[5, 10, 15, 20, 25, 33].map((n) => (
                  <option key={n} value={n}>
                    Up to {n} questions
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="practice-difficulty-select" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy">
                Difficulty
              </label>
              <select
                id="practice-difficulty-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyChoice)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
              >
                <option value="all">All difficulties</option>
                <option value="easy">Easy ({availability.difficulties.easy})</option>
                <option value="medium">Medium ({availability.difficulties.medium})</option>
                <option value="hard">Hard ({availability.difficulties.hard})</option>
              </select>
            </div>

            <div>
              <label htmlFor="practice-qtype-select" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy">
                Question Type
              </label>
              <select
                id="practice-qtype-select"
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value as QuestionTypeChoice)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
              >
                <option value="all">All types (MCQ + MSQ)</option>
                <option value="mcq_single">Single Choice (MCQ)</option>
                <option value="msq_multiple">Multi-Select (MSQ)</option>
              </select>
            </div>

            <div>
              <label htmlFor="practice-feedback-select" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy">
                Feedback Mode
              </label>
              <select
                id="practice-feedback-select"
                value={feedbackMode}
                onChange={(e) => setFeedbackMode(e.target.value as PracticeFeedbackMode)}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
              >
                <option value="immediate">Immediate feedback per question</option>
                <option value="end_of_session">Final review after full submission</option>
              </select>
            </div>
          </div>
        )}

        {actionError && (
          <p role="alert" className="text-xs font-medium text-error">
            {actionError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-ink-muted">
            Supports single-choice MCQ &amp; multi-select MSQ, bookmarking, and review flagging.
          </span>
          <Button
            variant="primary"
            size="lg"
            loading={starting}
            disabled={matchedAvailableCount === 0}
            onClick={() => void handleStartSession()}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Start Practice Session
          </Button>
        </div>
      </Card>

      {/* Domain Weight Alignment Overview */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-navy">
              CLF-C02 Exam Domain Balance
            </h2>
            <p className="text-xs text-ink-muted">
              Mixed sessions sample proportionally across official AWS CLF-C02 domain weights.
            </p>
          </div>
          <Layers className="h-5 w-5 text-cloud-blue" aria-hidden="true" />
        </div>
        <HorizontalScrollRow
          ariaLabel="CLF-C02 Domain Balance"
          className="mt-4"
          fadeFromClass="from-surface"
          contentClassName="gap-3 snap-x snap-mandatory"
        >
          {availability.officialWeights.map((w) => (
            <div
              key={w.domainSlug}
              className="w-[265px] sm:w-[300px] flex-1 shrink-0 snap-start rounded-xl border border-border-subtle bg-canvas p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-sm font-bold text-navy">{w.domainTitle}</span>
                <Badge tone="neutral">{w.officialWeightPercent}% weight</Badge>
              </div>
              <div className="mt-2">
                <ProgressBar
                  label={`${w.questionCount} questions (${w.sharePercent}% of current bank)`}
                  value={w.questionCount}
                  max={Math.max(1, availability.totalQuestions)}
                  showValue
                />
              </div>
            </div>
          ))}
        </HorizontalScrollRow>
      </Card>

      {/* Recent Sessions & Retry */}
      {analytics && analytics.recentSessions.length > 0 && (
        <section aria-labelledby="recent-sessions-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="recent-sessions-heading"
              className="font-heading text-base font-bold text-navy"
            >
              Recent Practice Sessions
            </h2>
            <Link href="/dashboard" className="text-xs font-semibold text-cloud-blue hover:underline">
              Full Analytics on Dashboard &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {analytics.recentSessions.map((session) => (
              <Card key={session.sessionId} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={session.scorePercent >= 70 ? 'success' : 'warning'}>
                        {session.scorePercent}% Score
                      </Badge>
                      <span className="text-xs text-ink-muted">
                        {session.correctCount} correct &bull; {session.incorrectCount} incorrect &bull;{' '}
                        {session.questionCount} questions
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-heading text-sm font-bold text-navy">
                      {session.selectionLabel}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/practice/${session.sessionId}`}
                      className={buttonClasses({ variant: 'outline', size: 'sm' })}
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      Review Answers
                    </Link>
                    {session.correctCount < session.questionCount && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={retryingId === session.sessionId}
                        onClick={() => void handleRetryIncorrect(session.sessionId)}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Retry Incorrect
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Weak topics callout if present */}
      {analytics && analytics.weakTopics.length > 0 && (
        <Card className="border-warning/35 bg-surface">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-orange" aria-hidden="true" />
            <h2 className="font-heading text-base font-bold text-navy">
              Recommended Focus Areas from Your Practice
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {analytics.weakTopics.slice(0, 4).map((wt) => (
              <div
                key={wt.topicSlug}
                className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-canvas p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-navy">{wt.topicTitle}</p>
                  <p className="text-xs text-ink-muted">
                    {wt.accuracyPercent}% ({wt.correctCount}/{wt.attemptedCount} answered)
                  </p>
                </div>
                <Link
                  href={`/concepts/${wt.conceptSlug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-orange hover:underline shrink-0"
                >
                  Revise <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
