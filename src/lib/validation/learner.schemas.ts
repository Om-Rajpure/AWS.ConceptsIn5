import { z } from 'zod';
import { safePlainTextSchema, uuidSchema } from './common.schemas';

/**
 * Strictly allowlisted profile update schema.
 * Rejects any attempt to inject user_id, role, or privilege fields.
 */
export const updateMeProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, 'Display name cannot be empty.')
      .max(120, 'Display name must be 120 characters or fewer.')
      .refine(
        (val) => !/<\s*script\b|javascript:|on\w+\s*=/i.test(val),
        'Invalid characters in display name.',
      )
      .nullable()
      .optional(),
    avatarAssetId: uuidSchema.nullable().optional(),
  })
  .strict();

export const upsertConceptProgressSchema = z
  .object({
    status: z.enum(['not_started', 'in_progress', 'completed']),
    lastSectionId: uuidSchema.nullable().optional(),
    allowUncomplete: z.boolean().optional(),
  })
  .strict();

export const createBookmarkSchema = z
  .object({
    targetType: z.enum(['concept', 'question']),
    conceptId: uuidSchema.optional(),
    questionId: uuidSchema.optional(),
    note: safePlainTextSchema(500).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.targetType === 'concept') {
      if (!val.conceptId || val.questionId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['conceptId'],
          message: 'Concept bookmark requires conceptId and must omit questionId.',
        });
      }
    } else if (val.targetType === 'question') {
      if (!val.questionId || val.conceptId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['questionId'],
          message: 'Question bookmark requires questionId and must omit conceptId.',
        });
      }
    }
  });
