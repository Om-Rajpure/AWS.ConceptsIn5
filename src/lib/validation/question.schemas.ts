import { z } from 'zod';
import { safePlainTextSchema, uuidSchema } from './common.schemas';

export const QUESTION_TYPES = ['mcq_single', 'msq_multiple'] as const;
export const QUESTION_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

export const questionOptionInputSchema = z.object({
  optionKey: z.string().regex(/^[A-F]$/, 'Option key must be A-F.'),
  optionText: safePlainTextSchema(1000),
  isCorrect: z.boolean(),
  optionExplanation: safePlainTextSchema(1500).optional(),
  sortOrder: z.number().int().min(0).max(10),
});

export const createQuestionSchema = z.object({
  questionCode: z.string().trim().min(2).max(64).optional(),
  questionType: z.enum(QUESTION_TYPES),
  topicIds: z.array(uuidSchema).min(1).max(10),
  stem: safePlainTextSchema(4000),
  scenarioContext: safePlainTextSchema(4000).optional(),
  difficulty: z.enum(QUESTION_DIFFICULTIES).default('medium'),
  explanation: safePlainTextSchema(4000),
  examDomainTag: safePlainTextSchema(120).optional(),
  sourceNote: safePlainTextSchema(1000).optional(),
  isOriginalPractice: z.literal(true).default(true),
  options: z.array(questionOptionInputSchema).min(2).max(6),
});

export const updateQuestionVersionSchema = z.object({
  stem: safePlainTextSchema(4000).optional(),
  scenarioContext: safePlainTextSchema(4000).nullable().optional(),
  difficulty: z.enum(QUESTION_DIFFICULTIES).optional(),
  explanation: safePlainTextSchema(4000).optional(),
  examDomainTag: safePlainTextSchema(120).nullable().optional(),
  sourceNote: safePlainTextSchema(1000).nullable().optional(),
  status: z.enum(['draft', 'in_review', 'approved', 'changes_requested', 'rejected']).optional(),
  options: z.array(questionOptionInputSchema).min(2).max(6).optional(),
});

export function validateQuestionPublishInvariants(params: {
  questionType: 'mcq_single' | 'msq_multiple';
  explanation: string;
  options: { is_correct: boolean }[];
}): string[] {
  const issues: string[] = [];
  if (params.explanation.trim().length < 5) {
    issues.push('Published questions require a meaningful explanation.');
  }
  if (params.options.length < 2) {
    issues.push('Published questions require at least 2 options.');
  }
  const correctCount = params.options.filter((o) => o.is_correct).length;
  if (params.questionType === 'mcq_single' && correctCount !== 1) {
    issues.push('MCQ single-select questions must have exactly 1 correct option.');
  }
  if (params.questionType === 'msq_multiple' && correctCount < 1) {
    issues.push('MSQ multi-select questions must have at least 1 correct option.');
  }
  return issues;
}
