import { z } from 'zod';
import { safeHttpUrlSchema, safePlainTextSchema, slugSchema, uuidSchema } from './common.schemas';

export const CONCEPT_TYPES = ['service', 'concept', 'feature', 'comparison', 'glossary'] as const;
export const CONCEPT_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export const CONCEPT_STATUSES = ['draft', 'published', 'retired'] as const;

export const CONCEPT_VERSION_STATUSES = [
  'draft',
  'in_review',
  'approved',
  'changes_requested',
  'published',
  'superseded',
  'rejected',
] as const;

export type ConceptVersionStatus = (typeof CONCEPT_VERSION_STATUSES)[number];

const ALLOWED_CONCEPT_TRANSITIONS: Record<ConceptVersionStatus, readonly ConceptVersionStatus[]> = {
  draft: ['in_review'],
  in_review: ['approved', 'changes_requested', 'rejected'],
  changes_requested: ['draft', 'in_review'],
  approved: ['published', 'changes_requested', 'rejected'],
  published: ['superseded'],
  superseded: [],
  rejected: [],
};

export function canTransitionConceptVersionStatus(
  from: ConceptVersionStatus,
  to: ConceptVersionStatus,
): boolean {
  return ALLOWED_CONCEPT_TRANSITIONS[from].includes(to);
}

export const MODE_VISIBILITY_VALUES = ['both', 'understand', 'revise'] as const;

export const BLOCK_PROVENANCE_VALUES = [
  'reference_content',
  'correction',
  'additional_knowledge',
] as const;

export const contentBlockSchema = z.discriminatedUnion('blockType', [
  z.object({
    blockType: z.literal('paragraph'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      text: safePlainTextSchema(8000),
      provenance: z.enum(BLOCK_PROVENANCE_VALUES).optional(),
    }),
  }),
  z.object({
    blockType: z.literal('heading'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      text: safePlainTextSchema(240),
      level: z.enum(['h2', 'h3']).optional(),
    }),
  }),
  z.object({
    blockType: z.literal('list'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      ordered: z.boolean().default(false),
      items: z.array(safePlainTextSchema(1000)).min(1).max(50),
    }),
  }),
  z.object({
    blockType: z.literal('table'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      headers: z.array(safePlainTextSchema(200)).min(1).max(12),
      rows: z.array(z.array(safePlainTextSchema(1000)).min(1).max(12)).min(1).max(100),
    }),
  }),
  z.object({
    blockType: z.literal('image'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      assetId: uuidSchema,
      altText: safePlainTextSchema(400),
      caption: safePlainTextSchema(400).optional(),
    }),
  }),
  z.object({
    blockType: z.literal('diagram'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      diagramId: slugSchema.optional(),
      assetId: uuidSchema.optional(),
      title: safePlainTextSchema(240),
      caption: safePlainTextSchema(500).optional(),
      altText: safePlainTextSchema(600),
    }).refine((d) => Boolean(d.diagramId || d.assetId), 'Diagram requires diagramId or assetId.'),
  }),
  z.object({
    blockType: z.literal('callout'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      variant: z.enum(['info', 'success', 'warning', 'error', 'exam-tip']),
      title: safePlainTextSchema(180).optional(),
      text: safePlainTextSchema(4000),
    }),
  }),
  z.object({
    blockType: z.literal('analogy'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      title: safePlainTextSchema(180).default('Real-World Analogy'),
      text: safePlainTextSchema(4000),
    }),
  }),
  z.object({
    blockType: z.literal('code'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      language: z.string().trim().min(1).max(40),
      label: safePlainTextSchema(180).optional(),
      code: z.string().min(1).max(12000),
    }),
  }),
  z.object({
    blockType: z.literal('related_links'),
    sortOrder: z.number().int().min(0),
    payload: z.object({
      links: z
        .array(
          z.object({
            label: safePlainTextSchema(180),
            conceptSlug: slugSchema.optional(),
            url: safeHttpUrlSchema.optional(),
          }).refine((l) => Boolean(l.conceptSlug || l.url), 'Link requires conceptSlug or url.'),
        )
        .min(1)
        .max(20),
    }),
  }),
]);

export const contentSectionInputSchema = z.object({
  sectionKey: slugSchema,
  title: safePlainTextSchema(180),
  modeVisibility: z.enum(MODE_VISIBILITY_VALUES).default('both'),
  sortOrder: z.number().int().min(0),
  isTocVisible: z.boolean().default(true),
  blocks: z.array(contentBlockSchema).min(1).max(100),
});

export const replaceSectionsSchema = z.object({
  summary: safePlainTextSchema(2000).optional(),
  understandIntro: safePlainTextSchema(4000).optional(),
  revisionSummary: safePlainTextSchema(4000).optional(),
  changeSummary: safePlainTextSchema(500).optional(),
  sections: z.array(contentSectionInputSchema).min(1).max(40),
});

export const createConceptSchema = z.object({
  title: safePlainTextSchema(180),
  slug: slugSchema,
  conceptType: z.enum(CONCEPT_TYPES),
  category: safePlainTextSchema(64).optional(),
  difficulty: z.enum(CONCEPT_DIFFICULTIES).optional(),
  shortDescription: safePlainTextSchema(600).optional(),
});

export const updateConceptSchema = z
  .object({
    title: safePlainTextSchema(180).optional(),
    conceptType: z.enum(CONCEPT_TYPES).optional(),
    category: safePlainTextSchema(64).nullable().optional(),
    difficulty: z.enum(CONCEPT_DIFFICULTIES).nullable().optional(),
    shortDescription: safePlainTextSchema(600).nullable().optional(),
    status: z.enum(['draft', 'retired']).optional(),
  })
  .strict();

export const createConceptVersionSchema = z.object({
  fromVersionId: uuidSchema.optional(),
  changeSummary: safePlainTextSchema(500).optional(),
});

export const reviewDecisionSchema = z.object({
  decision: z.enum(['approved', 'changes_requested', 'rejected']),
  reviewNotes: safePlainTextSchema(2000).optional(),
});

export const adminContentQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(CONCEPT_STATUSES).optional(),
  conceptType: z.enum(CONCEPT_TYPES).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
