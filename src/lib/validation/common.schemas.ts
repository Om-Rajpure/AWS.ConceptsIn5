import { z } from 'zod';

export const uuidSchema = z.string().uuid('Must be a valid UUID.');

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase letters, numbers, and hyphens.');

export const learningModeSchema = z.enum(['understand', 'revise']);

export const paginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (val) => val.startsWith('https://') || val.startsWith('http://'),
    'Only http(s) URLs are allowed.',
  );

/**
 * Rejects common executable HTML/script payloads inside structured text fields.
 */
export const safePlainTextSchema = (maxLength = 10000) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .refine(
      (val) => !/<\s*script\b|javascript:|on\w+\s*=/i.test(val),
      'Executable HTML, script tags, or event handlers are not permitted.',
    );
