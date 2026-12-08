import { z } from 'zod';

export const labDifficultySchema = z.enum(['all', 'beginner', 'intermediate', 'advanced']);

export const listLabsQuerySchema = z.object({
  pathSlug: z.string().trim().min(2).max(120).optional(),
  domainSlug: z.string().trim().min(2).max(120).optional(),
  topicSlug: z.string().trim().min(2).max(120).optional(),
  service: z.string().trim().min(1).max(80).optional(),
  difficulty: labDifficultySchema.default('all'),
  q: z.string().trim().max(120).optional(),
});

export const updateLabProgressSchema = z
  .object({
    currentStepNumber: z.coerce.number().int().min(1).max(50).optional(),
    toggleStepNumber: z.coerce.number().int().min(1).max(50).optional(),
    stepCompleted: z.boolean().optional(),
    toggleCleanupId: z.string().trim().min(1).max(80).optional(),
    cleanupChecked: z.boolean().optional(),
    markLabCompleted: z.boolean().optional(),
  })
  .strict();
