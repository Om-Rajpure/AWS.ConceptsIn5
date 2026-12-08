import type { ConceptVersionStatus } from '@/lib/validation/content.schemas';
import type { TaxonomyStatus } from '@/lib/validation/admin.schemas';
import type { CatalogSection } from '@/modules/learning/catalog.types';
import type { GuidedLab, LabVerificationStatus } from '@/modules/labs/labs.types';
import type { AppRole } from '@/lib/auth/roles';

export interface StudioAuditEntry {
  id: string;
  actorUserId: string;
  actorLabel: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface StudioPathItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  certificationCode: string | null;
  level: 'beginner' | 'intermediate' | 'advanced';
  status: TaxonomyStatus;
  sortOrder: number;
}

export interface StudioDomainItem {
  id: string;
  pathId: string;
  pathSlug: string;
  slug: string;
  title: string;
  description: string;
  examWeight: string | null;
  status: TaxonomyStatus;
  sortOrder: number;
}

export interface StudioTopicItem {
  id: string;
  domainId: string;
  slug: string;
  title: string;
  description: string;
  learningObjectives: string[];
  status: TaxonomyStatus;
  sortOrder: number;
  conceptCount: number;
}

export interface StudioTaxonomyData {
  mode: 'supabase' | 'preview';
  paths: StudioPathItem[];
  domains: StudioDomainItem[];
  topics: StudioTopicItem[];
}

export interface StudioConceptVersion {
  versionId: string;
  versionNumber: number;
  status: ConceptVersionStatus;
  understandIntro: string;
  revisionSummary: string;
  memoryTricks: string[];
  sourceLectures: string;
  reviewNotes: string | null;
  changeSummary: string | null;
  sections: CatalogSection[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface StudioConceptRecord {
  id: string;
  slug: string;
  title: string;
  conceptType: 'service' | 'concept' | 'feature' | 'comparison' | 'glossary';
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  domainSlug: string;
  topicSlug: string;
  shortDescription: string;
  status: TaxonomyStatus;
  currentVersionNumber: number;
  versions: StudioConceptVersion[];
  updatedAt: string;
}

export interface StudioQuestionOptionRecord {
  optionKey: string;
  optionText: string;
  isCorrect: boolean;
  optionExplanation: string;
  sortOrder: number;
}

export interface StudioQuestionRecord {
  questionId: string;
  questionVersionId: string;
  questionCode: string;
  questionType: 'mcq_single' | 'msq_multiple';
  versionNumber: number;
  status: ConceptVersionStatus;
  pathSlug: string;
  domainSlug: string;
  topicSlug: string;
  conceptSlug: string | null;
  stem: string;
  scenarioContext: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  examDomainTag: string;
  sourceNote: string | null;
  verificationNotes: string | null;
  isOriginalPractice: true;
  options: StudioQuestionOptionRecord[];
  updatedAt: string;
}

export type StudioLabPublicationStatus = 'draft' | 'in_review' | 'approved' | 'published' | 'retired';

export interface StudioLabRecord extends GuidedLab {
  status: StudioLabPublicationStatus;
  updatedAt: string;
}

export interface StudioAssetRecord {
  id: string;
  bucketName: 'public-learning-assets' | 'private-source-material';
  objectPath: string;
  assetType: 'image' | 'diagram' | 'document' | 'audio';
  mimeType: string;
  fileSizeBytes: number;
  originalFilename: string;
  altText: string;
  description: string | null;
  visibility: 'public' | 'private';
  noYoutubeScreenshotsAttested: boolean;
  createdAt: string;
}

export interface StudioUserRecord {
  userId: string;
  email: string;
  displayName: string;
  role: AppRole;
  accountStatus: 'active' | 'suspended';
  createdAt: string;
}

export interface PlatformSettingsMap {
  public_signup_enabled: boolean;
  practice_immediate_feedback_enabled: boolean;
  require_lab_cleanup_verification: boolean;
  editorial_policy_notice: string;
  default_practice_question_count: number;
}

export interface PendingReviewItem {
  id: string;
  kind: 'concept' | 'question' | 'lab';
  title: string;
  status: string;
  subtitle: string;
  updatedAt: string;
  href: string;
}

export interface AdminDashboardOverview {
  mode: 'supabase' | 'preview';
  totalUsersCount: number | null;
  stats: {
    pathsTotal: number;
    domainsTotal: number;
    topicsTotal: number;
    conceptsTotal: number;
    conceptsPublished: number;
    conceptsDraft: number;
    conceptsInReview: number;
    questionsTotal: number;
    questionsPublished: number;
    labsTotal: number;
    labsPublished: number;
    labsVerifiedTested: number;
    labsPendingVerification: number;
    assetsTotal: number;
  };
  pendingReviews: PendingReviewItem[];
  recentActivity: StudioAuditEntry[];
}

export interface StudioQuestionSeedFilter {
  search?: string;
  status?: string;
  domainSlug?: string;
}

export type { LabVerificationStatus };
