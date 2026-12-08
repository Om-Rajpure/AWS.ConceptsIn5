import { z } from 'zod';
import { safeHttpUrlSchema, safePlainTextSchema, slugSchema, uuidSchema } from './common.schemas';
import {
  CONCEPT_DIFFICULTIES,
  CONCEPT_TYPES,
  CONCEPT_VERSION_STATUSES,
  contentSectionInputSchema,
} from './content.schemas';
import { QUESTION_DIFFICULTIES, QUESTION_TYPES, questionOptionInputSchema } from './question.schemas';
import { ALLOWED_BUCKETS } from './asset.schemas';

export const TAXONOMY_KINDS = ['path', 'domain', 'topic'] as const;
export type TaxonomyKind = (typeof TAXONOMY_KINDS)[number];

export const TAXONOMY_STATUSES = ['draft', 'published', 'retired'] as const;
export type TaxonomyStatus = (typeof TAXONOMY_STATUSES)[number];

export const createTaxonomySchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('path'),
    title: safePlainTextSchema(160),
    slug: slugSchema,
    description: safePlainTextSchema(2000).optional(),
    certificationCode: safePlainTextSchema(32).optional(),
    level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
    sortOrder: z.number().int().min(0).default(0),
    status: z.enum(TAXONOMY_STATUSES).default('draft'),
  }),
  z.object({
    kind: z.literal('domain'),
    pathId: z.string().trim().min(1).max(120),
    title: safePlainTextSchema(160),
    slug: slugSchema,
    description: safePlainTextSchema(2000).optional(),
    examWeight: safePlainTextSchema(32).optional(),
    sortOrder: z.number().int().min(0).default(0),
    status: z.enum(TAXONOMY_STATUSES).default('draft'),
  }),
  z.object({
    kind: z.literal('topic'),
    domainId: z.string().trim().min(1).max(120),
    title: safePlainTextSchema(160),
    slug: slugSchema,
    description: safePlainTextSchema(2000).optional(),
    learningObjectives: z.array(safePlainTextSchema(400)).max(20).default([]),
    sortOrder: z.number().int().min(0).default(0),
    status: z.enum(TAXONOMY_STATUSES).default('draft'),
  }),
]);

export const updateTaxonomySchema = z
  .object({
    title: safePlainTextSchema(160).optional(),
    description: safePlainTextSchema(2000).nullable().optional(),
    certificationCode: safePlainTextSchema(32).nullable().optional(),
    level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    examWeight: safePlainTextSchema(32).nullable().optional(),
    learningObjectives: z.array(safePlainTextSchema(400)).max(20).optional(),
    sortOrder: z.number().int().min(0).optional(),
    status: z.enum(TAXONOMY_STATUSES).optional(),
  })
  .strict();

export const studioConceptCreateSchema = z.object({
  title: safePlainTextSchema(180),
  slug: slugSchema,
  conceptType: z.enum(CONCEPT_TYPES).default('concept'),
  category: safePlainTextSchema(64).optional(),
  difficulty: z.enum(CONCEPT_DIFFICULTIES).default('beginner'),
  domainSlug: slugSchema.optional(),
  topicSlug: slugSchema.optional(),
  shortDescription: safePlainTextSchema(600),
  understandIntro: safePlainTextSchema(4000).optional(),
  revisionSummary: safePlainTextSchema(4000).optional(),
  memoryTricks: z.array(safePlainTextSchema(500)).max(20).default([]),
  sourceLectures: safePlainTextSchema(200).optional(),
  sections: z.array(contentSectionInputSchema).max(40).optional(),
});

export const studioConceptUpdateSchema = z
  .object({
    title: safePlainTextSchema(180).optional(),
    conceptType: z.enum(CONCEPT_TYPES).optional(),
    category: safePlainTextSchema(64).nullable().optional(),
    difficulty: z.enum(CONCEPT_DIFFICULTIES).nullable().optional(),
    domainSlug: slugSchema.optional(),
    topicSlug: slugSchema.optional(),
    shortDescription: safePlainTextSchema(600).nullable().optional(),
    understandIntro: safePlainTextSchema(4000).optional(),
    revisionSummary: safePlainTextSchema(4000).optional(),
    memoryTricks: z.array(safePlainTextSchema(500)).max(20).optional(),
    sourceLectures: safePlainTextSchema(200).optional(),
    sections: z.array(contentSectionInputSchema).max(40).optional(),
    workflowAction: z
      .enum([
        'save_draft',
        'submit_review',
        'approve',
        'request_changes',
        'reject',
        'publish',
        'unpublish',
        'create_new_version',
      ])
      .optional(),
    reviewNotes: safePlainTextSchema(2000).optional(),
    changeSummary: safePlainTextSchema(500).optional(),
  })
  .strict();

export const studioConceptVersionStatusSchema = z.enum(CONCEPT_VERSION_STATUSES);

export const studioQuestionCreateSchema = z.object({
  questionCode: z.string().trim().min(2).max(64).optional(),
  questionType: z.enum(QUESTION_TYPES),
  pathSlug: slugSchema.default('aws-cloud-practitioner-clf-c02'),
  domainSlug: slugSchema,
  topicSlug: slugSchema,
  conceptSlug: slugSchema.optional(),
  topicIds: z.array(uuidSchema).max(10).optional(),
  stem: safePlainTextSchema(4000),
  scenarioContext: safePlainTextSchema(4000).optional(),
  difficulty: z.enum(QUESTION_DIFFICULTIES).default('medium'),
  explanation: safePlainTextSchema(4000),
  examDomainTag: safePlainTextSchema(120).optional(),
  sourceNote: safePlainTextSchema(1000).optional(),
  verificationNotes: safePlainTextSchema(1000).optional(),
  isOriginalPractice: z.literal(true).default(true),
  options: z.array(questionOptionInputSchema).min(2).max(6),
});

export const studioQuestionUpdateSchema = z
  .object({
    stem: safePlainTextSchema(4000).optional(),
    scenarioContext: safePlainTextSchema(4000).nullable().optional(),
    questionType: z.enum(QUESTION_TYPES).optional(),
    domainSlug: slugSchema.optional(),
    topicSlug: slugSchema.optional(),
    conceptSlug: slugSchema.nullable().optional(),
    difficulty: z.enum(QUESTION_DIFFICULTIES).optional(),
    explanation: safePlainTextSchema(4000).optional(),
    examDomainTag: safePlainTextSchema(120).nullable().optional(),
    sourceNote: safePlainTextSchema(1000).nullable().optional(),
    verificationNotes: safePlainTextSchema(1000).nullable().optional(),
    options: z.array(questionOptionInputSchema).min(2).max(6).optional(),
    action: z
      .enum(['save_draft', 'submit_review', 'approve', 'publish', 'unpublish', 'create_new_version'])
      .optional(),
  })
  .strict();

export const studioLabCommandSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: safePlainTextSchema(180),
  explanationBeforeCommand: safePlainTextSchema(1000),
  language: z.enum(['bash', 'json', 'text']).default('bash'),
  command: z.string().trim().min(1).max(4000),
  illustrativeOutput: z.string().max(4000).default(''),
  outputDisclaimer: safePlainTextSchema(400).default(
    'Illustrative CLI output for conceptual reference; exact ARNs, IDs, and timestamps vary in your AWS account.',
  ),
});

export const studioLabStepSchema = z.object({
  id: z.string().trim().min(1).max(80),
  stepNumber: z.number().int().min(1).max(50),
  stepKey: slugSchema,
  title: safePlainTextSchema(180),
  whatToDo: safePlainTextSchema(2000),
  whereToDoIt: safePlainTextSchema(500),
  whyItMatters: safePlainTextSchema(1500),
  howToVerify: safePlainTextSchema(1500),
  commands: z.array(studioLabCommandSchema).max(10).default([]),
  expectedOutcome: safePlainTextSchema(1500),
  warningNote: safePlainTextSchema(800).nullable().default(null),
});

export const studioLabCleanupItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: safePlainTextSchema(300),
  verificationHint: safePlainTextSchema(500),
  isCritical: z.boolean().default(true),
});

export const LAB_VERIFICATION_STATUSES = [
  'verified_tested',
  'verified_reference_pending_lab_test',
  'draft_pending_lab_test',
] as const;

export const LAB_PUBLICATION_STATUSES = ['draft', 'in_review', 'approved', 'published', 'retired'] as const;

export const studioLabCreateSchema = z.object({
  slug: slugSchema,
  title: safePlainTextSchema(180),
  summary: safePlainTextSchema(2000),
  pathSlug: slugSchema.default('aws-cloud-practitioner-clf-c02'),
  domainSlug: slugSchema,
  topicSlug: slugSchema,
  relatedConceptSlug: slugSchema.default('aws-global-infrastructure'),
  sourceLectures: safePlainTextSchema(200).default('Original ConceptsIn5 Admin Lab'),
  awsServices: z.array(safePlainTextSchema(80)).min(1).max(12),
  requiredResources: z.array(safePlainTextSchema(200)).min(1).max(20),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  estimatedMinutes: z.number().int().min(5).max(300).default(20),
  // Newly created labs cannot skip hands-on verification and start as tested automatically
  verificationStatus: z
    .enum(['verified_reference_pending_lab_test', 'draft_pending_lab_test'])
    .default('draft_pending_lab_test'),
  verificationNote: safePlainTextSchema(800).default(
    'Admin-authored draft lab; live AWS console execution verification pending.',
  ),
  costWarning: z.object({
    hasPotentialCharges: z.boolean().default(false),
    potentialChargesSummary: safePlainTextSchema(1000),
    chargeableResources: z.array(safePlainTextSchema(200)).max(20).default([]),
    freeTierEligibility: safePlainTextSchema(500),
    regionConsiderations: safePlainTextSchema(500),
    durationAndDrivers: safePlainTextSchema(500),
    cleanupGuaranteeNote: safePlainTextSchema(500),
  }),
  safetyRules: z.array(safePlainTextSchema(400)).min(1).max(20),
  learningObjectives: z.array(safePlainTextSchema(400)).min(1).max(20),
  prerequisites: z.array(safePlainTextSchema(400)).max(20).default([]),
  diagramId: slugSchema.default('iam-access-flow'),
  diagramTitle: safePlainTextSchema(200).default('Lab Architecture Flow'),
  diagramCaption: safePlainTextSchema(400).default('Conceptual workflow for this guided AWS lab.'),
  steps: z.array(studioLabStepSchema).min(1).max(30),
  troubleshooting: z
    .array(
      z.object({
        symptom: safePlainTextSchema(300),
        cause: safePlainTextSchema(500),
        resolution: safePlainTextSchema(600),
      }),
    )
    .max(20)
    .default([]),
  cleanupChecklist: z.array(studioLabCleanupItemSchema).min(1).max(20),
  officialReferences: z
    .array(
      z.object({
        label: safePlainTextSchema(180),
        url: safeHttpUrlSchema,
        note: safePlainTextSchema(400),
      }),
    )
    .max(12)
    .default([]),
  sortOrder: z.number().int().min(0).default(99),
});

export const studioLabUpdateSchema = studioLabCreateSchema
  .partial()
  .extend({
    verificationStatus: z.enum(LAB_VERIFICATION_STATUSES).optional(),
    status: z.enum(LAB_PUBLICATION_STATUSES).optional(),
    manualAwsExecutionConfirmed: z.boolean().optional(),
  })
  .strict();

export const studioAssetRegisterSchema = z.object({
  bucketName: z.enum(ALLOWED_BUCKETS),
  assetType: z.enum(['image', 'diagram', 'document', 'audio']),
  mimeType: z.string().trim().min(3).max(120),
  fileSizeBytes: z.number().int().positive().max(20 * 1024 * 1024),
  originalFilename: z.string().trim().min(1).max(200),
  altText: safePlainTextSchema(400),
  description: safePlainTextSchema(1000).optional(),
  noYoutubeScreenshotsAttested: z
    .boolean()
    .refine(
      (v) => v === true,
      'You must confirm the asset contains zero embedded tutorial/YouTube screenshots.',
    ),
});

export const adminUserUpdateSchema = z
  .object({
    role: z.enum(['user', 'admin']).optional(),
    accountStatus: z.enum(['active', 'suspended']).optional(),
    reason: safePlainTextSchema(400).optional(),
  })
  .refine(
    (v) => v.role !== undefined || v.accountStatus !== undefined,
    'Provide a role or accountStatus update.',
  );

export const platformSettingsUpdateSchema = z
  .object({
    public_signup_enabled: z.boolean().optional(),
    practice_immediate_feedback_enabled: z.boolean().optional(),
    require_lab_cleanup_verification: z.boolean().optional(),
    editorial_policy_notice: safePlainTextSchema(1000).optional(),
    default_practice_question_count: z.number().int().min(3).max(50).optional(),
  })
  .strict();

export type CreateTaxonomyInput = z.infer<typeof createTaxonomySchema>;
export type UpdateTaxonomyInput = z.infer<typeof updateTaxonomySchema>;
export type StudioConceptCreateInput = z.infer<typeof studioConceptCreateSchema>;
export type StudioConceptUpdateInput = z.infer<typeof studioConceptUpdateSchema>;
export type StudioQuestionCreateInput = z.infer<typeof studioQuestionCreateSchema>;
export type StudioQuestionUpdateInput = z.infer<typeof studioQuestionUpdateSchema>;
export type StudioLabCreateInput = z.infer<typeof studioLabCreateSchema>;
export type StudioLabUpdateInput = z.infer<typeof studioLabUpdateSchema>;
export type StudioAssetRegisterInput = z.infer<typeof studioAssetRegisterSchema>;
export type AdminUserUpdateInput = z.infer<typeof adminUserUpdateSchema>;
export type PlatformSettingsUpdateInput = z.infer<typeof platformSettingsUpdateSchema>;
