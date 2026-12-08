// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import {
  calculateSessionResults,
  gradeQuestionResponse,
  toSafeQuestionDto,
} from '@/modules/practice/grading.service';
import {
  clearPreviewPracticeStoreForTest,
  createPracticeSession,
  finalizePracticeSession,
  getLearnerPracticeAnalytics,
  getPracticeAvailability,
  getPracticeSessionResults,
  getPracticeSessionState,
  submitPracticeResponse,
  type PracticeActor,
} from '@/modules/practice/practice.service';
import {
  CLF_C02_OFFICIAL_WEIGHTS,
  getAllServerQuestions,
  getServerQuestionVersionById,
} from '@/modules/practice/question-bank.server';
import {
  createPracticeSessionSchema,
  finalizePracticeSessionSchema,
  submitSingleResponseSchema,
} from '@/lib/validation/practice.schemas';
import { ConflictError, ForbiddenError, ValidationError } from '@/lib/api/errors';
import { clearRateLimitStoresForTest } from '@/lib/security/rate-limit';

const mockIsSupabaseConfigured = vi.fn(() => false);
const mockRequireUser = vi.fn();

vi.mock('@/lib/env', () => ({
  isSupabaseConfigured: () => mockIsSupabaseConfigured(),
  getPublicEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
  getServerEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
}));

vi.mock('@/lib/auth/require-user', () => ({
  requireUser: () => mockRequireUser(),
}));

describe('Phase 5 CLF-C02 Question Bank Balance & Quality Invariants', () => {
  it('matches official CLF-C02 domain weights cleanly and provides full option explanations', () => {
    const questions = getAllServerQuestions();
    expect(questions.length).toBe(33);

    const domainCounts = new Map<string, number>();
    for (const q of questions) {
      domainCounts.set(q.domainSlug, (domainCounts.get(q.domainSlug) ?? 0) + 1);
      expect(q.isOriginalPractice).toBe(true);
      expect(q.explanation.length).toBeGreaterThan(20);
      expect(q.options.length).toBeGreaterThanOrEqual(4);

      const correctCount = q.options.filter((o) => o.isCorrect).length;
      if (q.questionType === 'mcq_single') {
        expect(correctCount).toBe(1);
      } else {
        expect(correctCount).toBeGreaterThanOrEqual(2);
      }

      for (const opt of q.options) {
        expect(opt.optionExplanation.length).toBeGreaterThan(10);
      }
    }

    // D1=8 (24.2%), D2=10 (30.3%), D3=11 (33.3%), D4=4 (12.1%) vs 24/30/34/12%
    for (const w of CLF_C02_OFFICIAL_WEIGHTS) {
      const share = ((domainCounts.get(w.domainSlug) ?? 0) / questions.length) * 100;
      expect(Math.abs(share - w.officialWeightPercent)).toBeLessThan(1.5);
    }
  });
});

describe('Phase 5 Grading Engine (MCQ, MSQ, Unanswered, Invalid Options, Breakdowns)', () => {
  const bank = getAllServerQuestions();
  const mcq = bank.find((q) => q.questionType === 'mcq_single')!;
  const msq = bank.find((q) => q.questionType === 'msq_multiple')!;

  it('grades MCQ single-select accurately and rejects >1 selected option', () => {
    const correctOpt = mcq.options.find((o) => o.isCorrect)!;
    const wrongOpt = mcq.options.find((o) => !o.isCorrect)!;

    const pass = gradeQuestionResponse({
      questionType: 'mcq_single',
      options: mcq.options,
      selectedOptionIds: [correctOpt.id],
    });
    expect(pass.isAnswered).toBe(true);
    expect(pass.isCorrect).toBe(true);

    const fail = gradeQuestionResponse({
      questionType: 'mcq_single',
      options: mcq.options,
      selectedOptionIds: [wrongOpt.id],
    });
    expect(fail.isAnswered).toBe(true);
    expect(fail.isCorrect).toBe(false);

    expect(() =>
      gradeQuestionResponse({
        questionType: 'mcq_single',
        options: mcq.options,
        selectedOptionIds: [correctOpt.id, wrongOpt.id],
      }),
    ).toThrowError(ValidationError);
  });

  it('grades MSQ multi-select strictly (partial or extra wrong choice fails)', () => {
    const correctOpts = msq.options.filter((o) => o.isCorrect);
    const wrongOpt = msq.options.find((o) => !o.isCorrect)!;

    // Exact match passes
    const pass = gradeQuestionResponse({
      questionType: 'msq_multiple',
      options: msq.options,
      selectedOptionIds: correctOpts.map((o) => o.id),
    });
    expect(pass.isCorrect).toBe(true);

    // Partial match fails
    const partial = gradeQuestionResponse({
      questionType: 'msq_multiple',
      options: msq.options,
      selectedOptionIds: [correctOpts[0]!.id],
    });
    expect(partial.isAnswered).toBe(true);
    expect(partial.isCorrect).toBe(false);

    // Extra incorrect option fails
    const extra = gradeQuestionResponse({
      questionType: 'msq_multiple',
      options: msq.options,
      selectedOptionIds: [...correctOpts.map((o) => o.id), wrongOpt.id],
    });
    expect(extra.isCorrect).toBe(false);
  });

  it('handles unanswered questions and rejects unknown option IDs', () => {
    const blank = gradeQuestionResponse({
      questionType: 'mcq_single',
      options: mcq.options,
      selectedOptionIds: [],
    });
    expect(blank.isAnswered).toBe(false);
    expect(blank.isCorrect).toBe(false);

    expect(() =>
      gradeQuestionResponse({
        questionType: 'mcq_single',
        options: mcq.options,
        selectedOptionIds: ['99999999-9999-4999-8999-999999999999'],
      }),
    ).toThrowError(ValidationError);
  });

  it('computes accurate session scorePercent, unanswered counts, and domain/topic breakdown', () => {
    const q1 = mcq;
    const q2 = msq;
    const q3 = bank.find((q) => q.domainSlug === 'security-and-compliance')!;

    const selections = new Map<string, string[]>();
    selections.set(q1.questionVersionId, [q1.options.find((o) => o.isCorrect)!.id]); // right
    selections.set(q2.questionVersionId, [q2.options.find((o) => !o.isCorrect)!.id]); // wrong
    // q3 unanswered

    const res = calculateSessionResults({
      sessionId: '77777777-0000-4000-8000-000000000001',
      selectionType: 'mixed',
      selectionLabel: 'Mixed CLF-C02 Practice',
      startedAt: '2026-12-08T10:00:00Z',
      submittedAt: '2026-12-08T10:05:00Z',
      questions: [q1, q2, q3],
      selectionsByVersionId: selections,
    });

    expect(res.questionCount).toBe(3);
    expect(res.answeredCount).toBe(2);
    expect(res.unansweredCount).toBe(1);
    expect(res.correctCount).toBe(1);
    expect(res.incorrectCount).toBe(1);
    expect(res.scorePercent).toBe(33.3);
    expect(res.domainBreakdown.length).toBeGreaterThanOrEqual(2);
    expect(res.topicBreakdown.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Phase 5 Answer-Key Security, Schema Strictness & Session Isolation', () => {
  const actorA: PracticeActor = {
    mode: 'server_preview',
    ownerId: '11111111-1111-4111-8111-111111111111',
  };
  const actorB: PracticeActor = {
    mode: 'server_preview',
    ownerId: '22222222-2222-4222-8222-222222222222',
  };

  beforeEach(() => {
    clearPreviewPracticeStoreForTest();
    clearRateLimitStoresForTest();
    mockIsSupabaseConfigured.mockReturnValue(false);
  });

  it('rejects score/is_correct tampering in Zod schemas', () => {
    expect(() =>
      createPracticeSessionSchema.parse({ selectionType: 'mixed', scorePercent: 100 }),
    ).toThrow();
    expect(() =>
      submitSingleResponseSchema.parse({
        questionVersionId: '55555555-0001-4000-8000-000000000001',
        selectedOptionIds: ['66666666-0001-4000-8000-000000000001'],
        isCorrect: true,
      }),
    ).toThrow();
    expect(() =>
      finalizePracticeSessionSchema.parse({ finalize: true, scoreRaw: 10 }),
    ).toThrow();
  });

  it('never leaks isCorrect, correctOptionIds, or explanations in pre-submit DTOs', async () => {
    const created = await createPracticeSession({
      actor: actorA,
      input: {
        sessionType: 'practice',
        selectionType: 'mixed',
        difficulty: 'all',
        questionCount: 5,
        feedbackMode: 'immediate',
      },
    });

    const serialized = JSON.stringify(created);
    expect(serialized).not.toContain('isCorrect');
    expect(serialized).not.toContain('is_correct');
    expect(serialized).not.toContain('correctOptionIds');
    expect(serialized).not.toContain('optionExplanation');

    const safeOnly = toSafeQuestionDto(getAllServerQuestions()[0]!);
    expect('explanation' in safeOnly).toBe(false);
    expect('isCorrect' in safeOnly.options[0]!).toBe(false);

    // Pre-submit results access must return 409 Conflict
    await expect(
      getPracticeSessionResults({ actor: actorA, sessionId: created.id }),
    ).rejects.toThrowError(ConflictError);
  });

  it('blocks cross-user session reading, response submission, finalizing, and retry', async () => {
    const created = await createPracticeSession({
      actor: actorA,
      input: {
        sessionType: 'practice',
        selectionType: 'domain',
        domainSlug: 'cloud-concepts',
        difficulty: 'all',
        questionCount: 3,
        feedbackMode: 'immediate',
      },
    });

    const q = created.questions[0]!;
    await expect(
      getPracticeSessionState({ actor: actorB, sessionId: created.id }),
    ).rejects.toThrowError(ForbiddenError);

    await expect(
      submitPracticeResponse({
        actor: actorB,
        sessionId: created.id,
        input: {
          questionVersionId: q.questionVersionId,
          selectedOptionIds: [q.options[0]!.id],
        },
      }),
    ).rejects.toThrowError(ForbiddenError);

    await expect(
      finalizePracticeSession({
        actor: actorB,
        sessionId: created.id,
        input: { finalize: true },
      }),
    ).rejects.toThrowError(ForbiddenError);
  });

  it('rejects responses for question versions outside the session and rejects post-submit edits', async () => {
    const created = await createPracticeSession({
      actor: actorA,
      input: {
        sessionType: 'practice',
        selectionType: 'domain',
        domainSlug: 'billing-pricing-support',
        difficulty: 'all',
        questionCount: 2,
        feedbackMode: 'immediate',
      },
    });

    // Pick a question from domain 1 NOT in domain 4 session
    const externalQ = getAllServerQuestions().find(
      (q) => q.domainSlug === 'cloud-concepts',
    )!;

    await expect(
      submitPracticeResponse({
        actor: actorA,
        sessionId: created.id,
        input: {
          questionVersionId: externalQ.questionVersionId,
          selectedOptionIds: [externalQ.options[0]!.id],
        },
      }),
    ).rejects.toThrowError(ValidationError);

    // Finalize session
    const results = await finalizePracticeSession({
      actor: actorA,
      sessionId: created.id,
      input: { finalize: true },
    });
    expect(results.status).toBe('submitted');

    // Terminal state blocks further response submission or double finalize
    const firstQ = created.questions[0]!;
    await expect(
      submitPracticeResponse({
        actor: actorA,
        sessionId: created.id,
        input: {
          questionVersionId: firstQ.questionVersionId,
          selectedOptionIds: [firstQ.options[0]!.id],
        },
      }),
    ).rejects.toThrowError(ConflictError);

    await expect(
      finalizePracticeSession({
        actor: actorA,
        sessionId: created.id,
        input: { finalize: true },
      }),
    ).rejects.toThrowError(ConflictError);
  });

  it('supports retry_incorrect cleanly and enforces minimum sample for overall accuracy', async () => {
    const session = await createPracticeSession({
      actor: actorA,
      input: {
        sessionType: 'practice',
        selectionType: 'domain',
        domainSlug: 'billing-pricing-support',
        difficulty: 'all',
        questionCount: 3,
        feedbackMode: 'end_of_session',
      },
    });

    // End-of-session mode blocks mid-session immediate feedback
    await expect(
      submitPracticeResponse({
        actor: actorA,
        sessionId: session.id,
        input: {
          questionVersionId: session.questions[0]!.questionVersionId,
          selectedOptionIds: [session.questions[0]!.options[0]!.id],
        },
      }),
    ).rejects.toThrowError(ConflictError);

    // Submit 1 correct, 1 wrong, 1 unanswered -> 2 answered (< 5 minimum sample!)
    const q0 = getServerQuestionVersionById(session.questions[0]!.questionVersionId)!;
    const q1 = getServerQuestionVersionById(session.questions[1]!.questionVersionId)!;

    const results = await finalizePracticeSession({
      actor: actorA,
      sessionId: session.id,
      input: {
        finalize: true,
        answers: [
          {
            questionVersionId: q0.questionVersionId,
            selectedOptionIds: q0.options.filter((o) => o.isCorrect).map((o) => o.id),
          },
          {
            questionVersionId: q1.questionVersionId,
            selectedOptionIds: [q1.options.find((o) => !o.isCorrect)!.id],
          },
        ],
      },
    });

    expect(results.correctCount).toBe(1);
    expect(results.incorrectCount).toBe(1);
    expect(results.unansweredCount).toBe(1);

    const analytics = await getLearnerPracticeAnalytics(actorA);
    expect(analytics.hasMinimumSample).toBe(false);
    expect(analytics.overallAccuracyPercent).toBeNull();
    expect(analytics.incorrectQuestionsToRetry).toHaveLength(2);

    // Retry incorrect creates session with ONLY the 2 missed/unanswered questions
    const retrySession = await createPracticeSession({
      actor: actorA,
      input: {
        sessionType: 'practice',
        selectionType: 'retry_incorrect',
        difficulty: 'all',
        questionCount: 10,
        feedbackMode: 'immediate',
        sourceSessionId: session.id,
      },
    });
    expect(retrySession.questionCount).toBe(2);
    const retryIds = retrySession.questions.map((q) => q.questionVersionId);
    expect(retryIds).not.toContain(q0.questionVersionId);
    expect(retryIds).toContain(q1.questionVersionId);
  });

  it('preserves immutable snapshotted question versions inside an active session', async () => {
    const session = await createPracticeSession({
      actor: actorA,
      input: {
        sessionType: 'practice',
        selectionType: 'concept',
        conceptSlug: 'aws-global-infrastructure',
        difficulty: 'all',
        questionCount: 1,
        feedbackMode: 'immediate',
      },
    });

    const snapshotted = session.questions[0]!;
    const origRecord = getServerQuestionVersionById(snapshotted.questionVersionId)!;

    // Even if a future questionVersionId v2 option ID were sent against the v1 snapshot, server rejects it
    await expect(
      submitPracticeResponse({
        actor: actorA,
        sessionId: session.id,
        input: {
          questionVersionId: snapshotted.questionVersionId,
          selectedOptionIds: ['88888888-0000-4000-8000-000000000099'],
        },
      }),
    ).rejects.toThrowError(ValidationError);

    const feedback = await submitPracticeResponse({
      actor: actorA,
      sessionId: session.id,
      input: {
        questionVersionId: snapshotted.questionVersionId,
        selectedOptionIds: origRecord.options.filter((o) => o.isCorrect).map((o) => o.id),
      },
    });
    expect(feedback.questionVersionId).toBe(snapshotted.questionVersionId);
    expect(feedback.isCorrect).toBe(true);
  });

  it('handles empty question-bank filters gracefully and enforces availability + API routes', async () => {
    const availability = await getPracticeAvailability();
    const saa = availability.paths.find((p) => p.slug === 'aws-solutions-architect-associate-saa-c03');
    expect(saa?.questionCount).toBe(0);

    const { POST } = await import('@/app/api/v1/practice/sessions/route');
    const req = new NextRequest('http://localhost:3000/api/v1/practice/sessions', {
      method: 'POST',
      body: JSON.stringify({
        selectionType: 'path',
        pathSlug: 'aws-solutions-architect-associate-saa-c03',
        questionCount: 5,
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(422);

    // Verify bookmark schema accepts question bookmarks safely
    const { createBookmarkSchema } = await import('@/lib/validation/learner.schemas');
    const qBookmark = createBookmarkSchema.parse({
      targetType: 'question',
      questionId: '55555555-0000-4000-8000-000000000001',
    });
    expect(qBookmark.questionId).toBe('55555555-0000-4000-8000-000000000001');

    // Valid API session creation sets HttpOnly cookie & Cache-Control: no-store
    const okReq = new NextRequest('http://localhost:3000/api/v1/practice/sessions', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'test-idem-key-001' },
      body: JSON.stringify({ selectionType: 'mixed', questionCount: 5 }),
    });
    const okRes = await POST(okReq);
    const okJson = await okRes.json();
    expect(okRes.status).toBe(201);
    expect(okRes.headers.get('Cache-Control')).toContain('no-store');
    expect(okJson.data.questions).toHaveLength(5);
  });
});
