import { z } from 'zod';
import { uuidSchema } from './common.schemas';

export const PRACTICE_SELECTION_TYPES = [
  'path',
  'domain',
  'topic',
  'concept',
  'mixed',
  'retry_incorrect',
] as const;

export const PRACTICE_FEEDBACK_MODES = ['immediate', 'end_of_session'] as const;

export const createPracticeSessionSchema = z
  .object({
    sessionType: z.enum(['practice', 'mock']).default('practice'),
    selectionType: z.enum(PRACTICE_SELECTION_TYPES).default('mixed'),
    pathSlug: z.string().trim().min(2).max(120).optional(),
    domainSlug: z.string().trim().min(2).max(120).optional(),
    domainId: uuidSchema.optional(),
    topicSlug: z.string().trim().min(2).max(120).optional(),
    topicId: uuidSchema.optional(),
    conceptSlug: z.string().trim().min(2).max(120).optional(),
    difficulty: z.enum(['all', 'easy', 'medium', 'hard']).default('all'),
    questionType: z.enum(['all', 'mcq_single', 'msq_multiple']).optional(),
    questionCount: z.coerce.number().int().min(1).max(50).default(10),
    feedbackMode: z.enum(PRACTICE_FEEDBACK_MODES).default('immediate'),
    sourceSessionId: z.string().trim().min(3).max(128).optional(),
  })
  .strict();

export const submitSingleResponseSchema = z
  .object({
    questionVersionId: uuidSchema,
    selectedOptionIds: z
      .array(uuidSchema)
      .min(1, 'Select at least one answer option before submitting.')
      .max(6),
    timeSpentSeconds: z.coerce.number().int().min(0).max(86400).optional(),
  })
  .strict();

export const saveDraftSelectionSchema = z
  .object({
    questionVersionId: uuidSchema,
    selectedOptionIds: z.array(uuidSchema).max(6),
    markedForReview: z.boolean().optional(),
  })
  .strict();

export const finalizeAnswerItemSchema = z
  .object({
    questionVersionId: uuidSchema,
    selectedOptionIds: z.array(uuidSchema).max(6),
    timeSpentSeconds: z.coerce.number().int().min(0).max(86400).optional(),
  })
  .strict();

export const finalizePracticeSessionSchema = z
  .object({
    finalize: z.literal(true),
    answers: z.array(finalizeAnswerItemSchema).max(100).optional(),
    durationSeconds: z.coerce.number().int().min(0).max(86400).optional(),
  })
  .strict();
