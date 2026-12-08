import { ValidationError } from '@/lib/api/errors';
import type { ServerQuestionOption, ServerQuestionRecord } from './question-bank.server';
import type {
  DomainPerformanceItem,
  PracticeQuestionType,
  PracticeResultsDto,
  QuestionFeedbackDto,
  SafeQuestionDto,
  TopicPerformanceItem,
} from './practice.types';

export const PRACTICE_SCORE_DISCLAIMER =
  'Original ConceptsIn5 practice score for learning reinforcement only — not an official AWS certification exam score or pass prediction.';

/**
 * Strips all answer keys (isCorrect), per-option explanations, and solution explanations
 * before sending question payloads to the browser.
 */
export function toSafeQuestionDto(record: ServerQuestionRecord): SafeQuestionDto {
  return {
    questionId: record.questionId,
    questionVersionId: record.questionVersionId,
    versionNumber: record.versionNumber,
    questionType: record.questionType,
    stem: record.stem,
    scenarioContext: record.scenarioContext,
    difficulty: record.difficulty,
    domainSlug: record.domainSlug,
    domainTitle: record.domainTitle,
    topicSlug: record.topicSlug,
    topicTitle: record.topicTitle,
    conceptSlug: record.conceptSlug,
    examDomainTag: record.examDomainTag,
    editorialStatus: record.editorialStatus,
    verificationNote: record.verificationNote,
    options: [...record.options]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((opt) => ({
        id: opt.id,
        key: opt.key,
        text: opt.text,
        sortOrder: opt.sortOrder,
      })),
  };
}

export interface GradedOutcome {
  isAnswered: boolean;
  isCorrect: boolean;
  selectedOptionIds: string[];
  correctOptionIds: string[];
}

/**
 * Validates and grades a learner's selected option IDs strictly on the server.
 */
export function gradeQuestionResponse(params: {
  questionType: PracticeQuestionType;
  options: readonly Pick<ServerQuestionOption, 'id' | 'isCorrect'>[];
  selectedOptionIds: readonly string[];
}): GradedOutcome {
  const validOptionIds = new Set(params.options.map((o) => o.id));
  const uniqueSelected = Array.from(new Set(params.selectedOptionIds));

  for (const optionId of uniqueSelected) {
    if (!validOptionIds.has(optionId)) {
      throw new ValidationError(
        'One or more selected option IDs do not belong to this question version.',
        [{ field: 'selectedOptionIds', issue: `Invalid option ID: ${optionId}` }],
      );
    }
  }

  if (params.questionType === 'mcq_single' && uniqueSelected.length > 1) {
    throw new ValidationError(
      'Single-choice (MCQ) questions allow only one selected option.',
      [{ field: 'selectedOptionIds', issue: 'Too many options selected for mcq_single.' }],
    );
  }

  const correctOptionIds = params.options
    .filter((o) => o.isCorrect)
    .map((o) => o.id);

  if (uniqueSelected.length === 0) {
    return {
      isAnswered: false,
      isCorrect: false,
      selectedOptionIds: [],
      correctOptionIds,
    };
  }

  const expectedSet = new Set(correctOptionIds);
  const isCorrect =
    uniqueSelected.length === expectedSet.size &&
    uniqueSelected.every((id) => expectedSet.has(id));

  return {
    isAnswered: true,
    isCorrect,
    selectedOptionIds: uniqueSelected,
    correctOptionIds,
  };
}

export function toQuestionFeedbackDto(
  record: ServerQuestionRecord,
  graded: GradedOutcome,
): QuestionFeedbackDto {
  return {
    questionId: record.questionId,
    questionVersionId: record.questionVersionId,
    questionType: record.questionType,
    selectedOptionIds: graded.selectedOptionIds,
    correctOptionIds: graded.correctOptionIds,
    isCorrect: graded.isCorrect,
    isAnswered: graded.isAnswered,
    explanation: record.explanation,
    sourceNote: record.sourceNote,
    verificationNote: record.verificationNote,
    options: [...record.options]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((opt) => ({
        id: opt.id,
        key: opt.key,
        text: opt.text,
        isCorrect: opt.isCorrect,
        optionExplanation: opt.optionExplanation,
      })),
  };
}

export function calculateSessionResults(params: {
  sessionId: string;
  selectionType: string;
  selectionLabel: string;
  startedAt: string;
  submittedAt: string;
  questions: readonly ServerQuestionRecord[];
  selectionsByVersionId: ReadonlyMap<string, readonly string[]>;
}): PracticeResultsDto {
  let answeredCount = 0;
  let correctCount = 0;

  const domainMap = new Map<
    string,
    { domainSlug: string; domainTitle: string; total: number; correct: number }
  >();
  const topicMap = new Map<
    string,
    { topicSlug: string; topicTitle: string; conceptSlug: string; total: number; correct: number }
  >();

  const items = params.questions.map((record) => {
    const selected = params.selectionsByVersionId.get(record.questionVersionId) ?? [];
    const graded = gradeQuestionResponse({
      questionType: record.questionType,
      options: record.options,
      selectedOptionIds: selected,
    });

    if (graded.isAnswered) answeredCount += 1;
    if (graded.isCorrect) correctCount += 1;

    const dEntry = domainMap.get(record.domainSlug) ?? {
      domainSlug: record.domainSlug,
      domainTitle: record.domainTitle,
      total: 0,
      correct: 0,
    };
    dEntry.total += 1;
    if (graded.isCorrect) dEntry.correct += 1;
    domainMap.set(record.domainSlug, dEntry);

    const tEntry = topicMap.get(record.topicSlug) ?? {
      topicSlug: record.topicSlug,
      topicTitle: record.topicTitle,
      conceptSlug: record.conceptSlug,
      total: 0,
      correct: 0,
    };
    tEntry.total += 1;
    if (graded.isCorrect) tEntry.correct += 1;
    topicMap.set(record.topicSlug, tEntry);

    return {
      question: toSafeQuestionDto(record),
      feedback: toQuestionFeedbackDto(record, graded),
    };
  });

  const questionCount = params.questions.length;
  const unansweredCount = questionCount - answeredCount;
  const incorrectCount = answeredCount - correctCount;
  const scorePercent =
    questionCount > 0 ? Number(((correctCount / questionCount) * 100).toFixed(1)) : 0;

  const domainBreakdown: DomainPerformanceItem[] = Array.from(domainMap.values()).map((d) => ({
    ...d,
    accuracyPercent: Number(((d.correct / d.total) * 100).toFixed(1)),
  }));

  const topicBreakdown: TopicPerformanceItem[] = Array.from(topicMap.values()).map((t) => ({
    ...t,
    accuracyPercent: Number(((t.correct / t.total) * 100).toFixed(1)),
  }));

  return {
    sessionId: params.sessionId,
    selectionType: params.selectionType,
    selectionLabel: params.selectionLabel,
    status: 'submitted',
    startedAt: params.startedAt,
    submittedAt: params.submittedAt,
    questionCount,
    answeredCount,
    unansweredCount,
    correctCount,
    incorrectCount,
    scorePercent,
    scoreDisclaimer: PRACTICE_SCORE_DISCLAIMER,
    domainBreakdown,
    topicBreakdown,
    items,
  };
}
