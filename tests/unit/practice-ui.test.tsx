import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PracticeHubClient } from '@/components/practice/PracticeHubClient';
import { PracticeSessionRunner } from '@/components/practice/PracticeSessionRunner';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/practice',
}));

vi.mock('@/components/auth/SessionStatusProvider', () => ({
  useSessionStatus: () => ({
    status: 'unconfigured',
    user: null,
    signingOut: false,
    refreshSession: vi.fn(),
    signOut: vi.fn(),
  }),
}));

describe('Phase 5 Practice Arena UI workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('shows official weights, supports empty path notice, and launches a practice session', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            source: 'server_catalog',
            totalQuestions: 33,
            officialWeights: [
              {
                domainSlug: 'cloud-concepts',
                domainTitle: 'Domain 1 — Cloud Concepts',
                officialWeightPercent: 24,
                questionCount: 8,
                sharePercent: 24.2,
              },
            ],
            paths: [
              {
                slug: 'aws-cloud-practitioner-clf-c02',
                title: 'AWS Certified Cloud Practitioner',
                certificationCode: 'CLF-C02',
                availability: 'featured',
                questionCount: 33,
              },
              {
                slug: 'aws-solutions-architect-associate-saa-c03',
                title: 'AWS Solutions Architect Associate',
                certificationCode: 'SAA-C03',
                availability: 'upcoming',
                questionCount: 0,
              },
            ],
            domains: [
              {
                id: 'd1',
                slug: 'cloud-concepts',
                title: 'Domain 1 — Cloud Concepts',
                examWeight: '24%',
                questionCount: 8,
              },
            ],
            topics: [
              {
                id: 't1',
                slug: 'cloud-computing-foundations',
                domainSlug: 'cloud-concepts',
                title: 'Cloud Computing Foundations',
                questionCount: 4,
              },
            ],
            concepts: [
              {
                slug: 'aws-global-infrastructure',
                title: 'AWS Global Infrastructure',
                topicSlug: 'aws-global-infrastructure-topic',
                domainSlug: 'cloud-concepts',
                readiness: 'reviewed_ready',
                questionCount: 3,
              },
            ],
            difficulties: { easy: 10, medium: 19, hard: 4 },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            submittedSessionsCount: 0,
            recentSessions: [],
            weakTopics: [],
            recommendedRevisionConcepts: [],
            incorrectQuestionsToRetry: [],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: { id: '77777777-0000-4000-8000-000000000001' },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(<PracticeHubClient />);

    expect(await screen.findByText('Configure Practice Session')).toBeInTheDocument();
    expect(screen.getByText(/Not official AWS exam questions/i)).toBeInTheDocument();

    // Verify empty path state for SAA-C03
    await user.click(screen.getByRole('tab', { name: 'By Path' }));
    await user.selectOptions(
      screen.getByLabelText('Certification Path'),
      'aws-solutions-architect-associate-saa-c03',
    );
    expect(
      screen.getByText('No published practice questions for this selection yet'),
    ).toBeInTheDocument();

    // Switch back to Mixed & launch
    await user.click(screen.getByRole('tab', { name: 'Mixed CLF-C02' }));
    await user.click(screen.getByRole('button', { name: /Start Practice Session/i }));

    expect(mockPush).toHaveBeenCalledWith('/practice/77777777-0000-4000-8000-000000000001');
    vi.unstubAllGlobals();
  });

  it('handles option selection, immediate check, bookmarking, and submit confirmation -> results', async () => {
    const user = userEvent.setup();
    const sessionId = '77777777-0000-4000-8000-000000000001';
    const qId = '55555555-0000-4000-8000-000000000001';
    const qvId = '55555555-0001-4000-8000-000000000001';
    const optA = '66666666-0001-4000-8000-000000000001';
    const optB = '66666666-0001-4000-8000-000000000002';

    const safeSession = {
      id: sessionId,
      sessionType: 'practice',
      selectionType: 'mixed',
      selectionLabel: 'Mixed CLF-C02 Practice',
      feedbackMode: 'immediate',
      status: 'in_progress',
      questionCount: 1,
      startedAt: '2026-12-08T10:00:00Z',
      submittedAt: null,
      questions: [
        {
          questionId: qId,
          questionVersionId: qvId,
          versionNumber: 1,
          questionType: 'mcq_single',
          stem: 'Which capacity mistake leaves bought servers idle?',
          scenarioContext: null,
          difficulty: 'easy',
          domainSlug: 'cloud-concepts',
          domainTitle: 'Domain 1 — Cloud Concepts',
          topicSlug: 'cloud-computing-foundations',
          topicTitle: 'Cloud Foundations',
          conceptSlug: 'traditional-vs-cloud-and-virtualization',
          examDomainTag: 'D1: Cloud Concepts',
          editorialStatus: 'reviewed_ready',
          verificationNote: null,
          options: [
            { id: optA, key: 'A', text: 'Over-provisioning', sortOrder: 0 },
            { id: optB, key: 'B', text: 'Under-provisioning', sortOrder: 1 },
          ],
        },
      ],
      feedbackByVersionId: {},
      draftSelectionsByVersionId: {},
      markedQuestionVersionIds: [],
    };

    const fetchMock = vi
      .fn()
      // Initial session load
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: safeSession }),
      })
      // Draft PATCH when clicking radio option
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { saved: true } }),
      })
      // Immediate response check
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            questionId: qId,
            questionVersionId: qvId,
            questionType: 'mcq_single',
            selectedOptionIds: [optB],
            correctOptionIds: [optA],
            isCorrect: false,
            isAnswered: true,
            explanation: 'Over-provisioning buys too much upfront capacity.',
            sourceNote: 'ConceptsIn5 Lecture 01.',
            verificationNote: null,
            options: [
              {
                id: optA,
                key: 'A',
                text: 'Over-provisioning',
                isCorrect: true,
                optionExplanation: 'Correct: idle bought capacity.',
              },
              {
                id: optB,
                key: 'B',
                text: 'Under-provisioning',
                isCorrect: false,
                optionExplanation: 'Incorrect: lack of capacity during peaks.',
              },
            ],
          },
        }),
      })
      // Final submit
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            sessionId,
            selectionType: 'mixed',
            selectionLabel: 'Mixed CLF-C02 Practice',
            status: 'submitted',
            startedAt: '2026-12-08T10:00:00Z',
            submittedAt: '2026-12-08T10:02:00Z',
            questionCount: 1,
            answeredCount: 1,
            unansweredCount: 0,
            correctCount: 0,
            incorrectCount: 1,
            scorePercent: 0,
            scoreDisclaimer: 'Original ConceptsIn5 practice score.',
            domainBreakdown: [
              {
                domainSlug: 'cloud-concepts',
                domainTitle: 'Domain 1 — Cloud Concepts',
                total: 1,
                correct: 0,
                accuracyPercent: 0,
              },
            ],
            topicBreakdown: [
              {
                topicSlug: 'cloud-computing-foundations',
                topicTitle: 'Cloud Foundations',
                conceptSlug: 'traditional-vs-cloud-and-virtualization',
                total: 1,
                correct: 0,
                accuracyPercent: 0,
              },
            ],
            items: [
              {
                question: safeSession.questions[0],
                feedback: {
                  questionId: qId,
                  questionVersionId: qvId,
                  questionType: 'mcq_single',
                  selectedOptionIds: [optB],
                  correctOptionIds: [optA],
                  isCorrect: false,
                  isAnswered: true,
                  explanation: 'Over-provisioning buys too much upfront capacity.',
                  sourceNote: 'ConceptsIn5 Lecture 01.',
                  verificationNote: null,
                  options: [
                    {
                      id: optA,
                      key: 'A',
                      text: 'Over-provisioning',
                      isCorrect: true,
                      optionExplanation: 'Correct: idle bought capacity.',
                    },
                    {
                      id: optB,
                      key: 'B',
                      text: 'Under-provisioning',
                      isCorrect: false,
                      optionExplanation: 'Incorrect: lack of capacity during peaks.',
                    },
                  ],
                },
              },
            ],
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(<PracticeSessionRunner sessionSlugOrId={sessionId} />);

    expect(
      await screen.findByText('Which capacity mistake leaves bought servers idle?'),
    ).toBeInTheDocument();

    // Bookmark question locally
    await user.click(screen.getByRole('button', { name: /^Save$/i }));
    expect(screen.getByRole('button', { name: /^Saved$/i })).toBeInTheDocument();

    // Select distractor option B and check immediate explanation
    await user.click(screen.getByLabelText(/B\.\s*Under-provisioning/i));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));
    expect(
      await screen.findByText('Incorrect: lack of capacity during peaks.'),
    ).toBeInTheDocument();

    // Finish & confirm submission modal
    await user.click(screen.getByRole('button', { name: /Finish & Submit/i }));
    expect(screen.getByRole('dialog', { name: /Submit Practice Session\?/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm Submit/i }));

    expect(await screen.findByText('Practice Results: 0%')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Retry 1 Missed Question/i }),
    ).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('orders practice buttons Previous | Check Answer | Finish & Submit | Next and emphasizes Next', async () => {
    const user = userEvent.setup();
    const sessionId = '44444444-4444-4444-8444-444444444444';
    const q1VerId = '55555555-5555-4555-8555-555555555551';
    const q2VerId = '55555555-5555-4555-8555-555555555552';

    const twoQuestionSession = {
      id: sessionId,
      sessionType: 'practice',
      selectionType: 'mixed',
      selectionLabel: 'Mixed CLF-C02 Practice',
      status: 'in_progress',
      feedbackMode: 'immediate',
      startedAt: '2026-12-09T07:00:00Z',
      submittedAt: null,
      questionCount: 2,
      answeredCount: 0,
      questions: [
        {
          questionId: '55555555-0000-4000-8000-000000000010',
          questionVersionId: q1VerId,
          questionCode: 'Q-1',
          questionType: 'mcq_single',
          stem: 'Question 1 stem?',
          scenarioContext: null,
          difficulty: 'easy',
          domainSlug: 'cloud-concepts',
          domainTitle: 'Domain 1',
          topicSlug: 'cloud-computing-foundations',
          topicTitle: 'Cloud Foundations',
          conceptSlug: 'traditional-vs-cloud-and-virtualization',
          examDomainTag: 'Domain 1',
          editorialStatus: 'reviewed_ready',
          options: [
            { id: '66666666-6666-4666-8666-666666666601', key: 'A', text: 'Option A1' },
            { id: '66666666-6666-4666-8666-666666666602', key: 'B', text: 'Option B1' },
          ],
        },
        {
          questionId: '55555555-0000-4000-8000-000000000011',
          questionVersionId: q2VerId,
          questionCode: 'Q-2',
          questionType: 'mcq_single',
          stem: 'Question 2 stem?',
          scenarioContext: null,
          difficulty: 'medium',
          domainSlug: 'cloud-concepts',
          domainTitle: 'Domain 1',
          topicSlug: 'cloud-computing-foundations',
          topicTitle: 'Cloud Foundations',
          conceptSlug: 'aws-global-infrastructure',
          examDomainTag: 'Domain 1',
          editorialStatus: 'reviewed_ready',
          options: [
            { id: '66666666-6666-4666-8666-666666666603', key: 'A', text: 'Option A2' },
            { id: '66666666-6666-4666-8666-666666666604', key: 'B', text: 'Option B2' },
          ],
        },
      ],
      feedbackByVersionId: {},
      draftSelectionsByVersionId: {},
      markedQuestionVersionIds: [],
    };

    const fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      json: async () => ({ data: twoQuestionSession }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    render(<PracticeSessionRunner sessionSlugOrId={sessionId} />);
    expect(await screen.findByText('Question 1 stem?')).toBeInTheDocument();

    const actionBar = screen.getByTestId('practice-action-bar');
    const buttons = Array.from(actionBar.querySelectorAll('button')).map((b) =>
      (b.textContent ?? '').trim(),
    );
    expect(buttons).toEqual(['Previous', 'Check Answer', 'Finish & Submit', 'Next']);

    const nextBtn = screen.getByRole('button', { name: /^Next$/i });
    const finishBtn = screen.getByRole('button', { name: /Finish & Submit/i });
    const prevBtn = screen.getByRole('button', { name: /^Previous$/i });
    const checkBtn = screen.getByRole('button', { name: /Check Answer/i });

    expect(prevBtn).toBeDisabled();
    expect(checkBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();
    expect(nextBtn.className).toContain('bg-[#C65D25]');
    expect(nextBtn.className).toContain('text-white');
    expect(finishBtn.className).toContain('border-[#E8E3DD]');
    expect(finishBtn.className).toContain('bg-surface');

    // Clicking Next advances to Question 2 without opening submit confirmation
    await user.click(nextBtn);
    expect(await screen.findByText('Question 2 stem?')).toBeInTheDocument();
    expect(
      screen.queryByRole('dialog', { name: /Submit Practice Session\?/i }),
    ).not.toBeInTheDocument();

    // On final question: Previous is enabled, Next is safely disabled, Finish & Submit remains enabled
    expect(screen.getByRole('button', { name: /^Previous$/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Next$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Finish & Submit/i })).toBeEnabled();

    vi.unstubAllGlobals();
  });
});
