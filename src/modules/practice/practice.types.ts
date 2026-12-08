export type PracticeQuestionType = 'mcq_single' | 'msq_multiple';
export type PracticeDifficulty = 'easy' | 'medium' | 'hard';
export type PracticeFeedbackMode = 'immediate' | 'end_of_session';
export type PracticeSessionStatus = 'in_progress' | 'submitted' | 'abandoned' | 'expired';

export interface SafeOptionDto {
  id: string;
  key: string;
  text: string;
  sortOrder: number;
}

export interface SafeQuestionDto {
  questionId: string;
  questionVersionId: string;
  versionNumber: number;
  questionType: PracticeQuestionType;
  stem: string;
  scenarioContext: string | null;
  difficulty: PracticeDifficulty;
  domainSlug: string;
  domainTitle: string;
  topicSlug: string;
  topicTitle: string;
  conceptSlug: string;
  examDomainTag: string;
  editorialStatus: 'reviewed_ready' | 'needs_aws_verification';
  verificationNote: string | null;
  options: SafeOptionDto[];
}

export interface RevealedOptionDto {
  id: string;
  key: string;
  text: string;
  isCorrect: boolean;
  optionExplanation: string | null;
}

export interface QuestionFeedbackDto {
  questionId: string;
  questionVersionId: string;
  questionType: PracticeQuestionType;
  selectedOptionIds: string[];
  correctOptionIds: string[];
  isCorrect: boolean;
  isAnswered: boolean;
  explanation: string;
  sourceNote: string | null;
  verificationNote: string | null;
  options: RevealedOptionDto[];
}

export interface PracticeSessionStateDto {
  id: string;
  sessionType: 'practice' | 'mock';
  selectionType: string;
  selectionLabel: string;
  feedbackMode: PracticeFeedbackMode;
  status: PracticeSessionStatus;
  questionCount: number;
  startedAt: string;
  submittedAt: string | null;
  questions: SafeQuestionDto[];
  feedbackByVersionId: Record<string, QuestionFeedbackDto>;
  draftSelectionsByVersionId: Record<string, string[]>;
  markedQuestionVersionIds: string[];
}

export interface DomainPerformanceItem {
  domainSlug: string;
  domainTitle: string;
  total: number;
  correct: number;
  accuracyPercent: number;
}

export interface TopicPerformanceItem {
  topicSlug: string;
  topicTitle: string;
  conceptSlug: string;
  total: number;
  correct: number;
  accuracyPercent: number;
}

export interface PracticeResultsDto {
  sessionId: string;
  selectionType: string;
  selectionLabel: string;
  status: 'submitted';
  startedAt: string;
  submittedAt: string;
  questionCount: number;
  answeredCount: number;
  unansweredCount: number;
  correctCount: number;
  incorrectCount: number;
  scorePercent: number;
  scoreDisclaimer: string;
  domainBreakdown: DomainPerformanceItem[];
  topicBreakdown: TopicPerformanceItem[];
  items: {
    question: SafeQuestionDto;
    feedback: QuestionFeedbackDto;
  }[];
}

export interface PracticeAvailabilityDto {
  source: 'supabase' | 'server_catalog';
  totalQuestions: number;
  officialWeights: {
    domainSlug: string;
    domainTitle: string;
    officialWeightPercent: number;
    questionCount: number;
    sharePercent: number;
  }[];
  paths: {
    slug: string;
    title: string;
    certificationCode: string;
    availability: 'featured' | 'upcoming';
    questionCount: number;
  }[];
  domains: {
    id: string;
    slug: string;
    title: string;
    examWeight: string;
    questionCount: number;
  }[];
  topics: {
    id: string;
    slug: string;
    domainSlug: string;
    title: string;
    questionCount: number;
  }[];
  concepts: {
    slug: string;
    title: string;
    topicSlug: string;
    domainSlug: string;
    readiness: 'reviewed_ready' | 'editorial_draft';
    questionCount: number;
  }[];
  difficulties: {
    easy: number;
    medium: number;
    hard: number;
  };
}

export interface PracticeAnalyticsDto {
  hasMinimumSample: boolean;
  minimumSampleRequired: number;
  questionsAttemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  overallAccuracyPercent: number | null;
  submittedSessionsCount: number;
  recentSessions: {
    sessionId: string;
    selectionLabel: string;
    questionCount: number;
    correctCount: number;
    incorrectCount: number;
    scorePercent: number;
    submittedAt: string;
  }[];
  weakTopics: {
    topicSlug: string;
    topicTitle: string;
    conceptSlug: string;
    attemptedCount: number;
    correctCount: number;
    accuracyPercent: number;
  }[];
  recommendedRevisionConcepts: {
    conceptSlug: string;
    conceptTitle: string;
    reason: string;
  }[];
  incorrectQuestionsToRetry: {
    questionId: string;
    questionVersionId: string;
    sessionId: string;
    stem: string;
    domainTitle: string;
    topicTitle: string;
    conceptSlug: string;
  }[];
}
