import type { EditorialStatus, LearningStatus } from '@/components/ui/Badge';

export type LearningMode = 'understand' | 'revise';

export type ContentBlockType =
  | 'paragraph'
  | 'heading'
  | 'list'
  | 'table'
  | 'callout'
  | 'analogy'
  | 'code'
  | 'diagram';

export interface ContentBlock {
  id: string;
  blockType: ContentBlockType;
  provenance?: 'reference_content' | 'correction' | 'additional_knowledge';
  payload: Record<string, unknown>;
}

export interface ContentSection {
  id: string;
  sectionKey: string;
  title: string;
  modeVisibility: 'both' | LearningMode;
  blocks: ContentBlock[];
}

export interface ConceptPreviewRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: 'beginner' | 'intermediate';
  estimatedMinutes: number | null;
  status: EditorialStatus;
  isShellPreview: boolean;
  understandIntro: string;
  revisionSummary: string;
  keywords: string[];
  sections: ContentSection[];
  relatedConcepts: { slug: string; title: string; category: string }[];
  references: { label: string; type: string; note: string }[];
}

export interface TopicPreview {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: LearningStatus;
  conceptCount: number;
  availability: 'preview' | 'pending_editorial';
  concepts: {
    slug: string;
    title: string;
    category: string;
    status: LearningStatus;
    estimatedMinutes: number | null;
    availability: 'preview' | 'pending_editorial';
  }[];
}

export interface DomainPreview {
  id: string;
  slug: string;
  title: string;
  description: string;
  topics: TopicPreview[];
}

export interface LearningPathPreview {
  id: string;
  slug: string;
  title: string;
  certificationCode: string;
  level: string;
  description: string;
  availability: 'featured' | 'upcoming';
  domains: DomainPreview[];
}

export interface PracticeQuestionPreview {
  id: string;
  questionType: 'mcq_single' | 'msq_multiple';
  topicTitle: string;
  difficulty: 'easy' | 'medium';
  stem: string;
  options: { id: string; key: string; text: string }[];
  // Note: In Phase 5, correctOptionIds & explanations are strictly server-only until submission.
  // For Phase 1 UI shell demonstration only, demo grading is marked as a UI shell preview.
  demoCorrectKeys: string[];
  demoExplanation: string;
}
