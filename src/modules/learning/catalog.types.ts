import type { LearningMode } from '@/modules/shell-preview/types';

export type EditorialReadiness = 'reviewed_ready' | 'editorial_draft';

export type CatalogProvenance =
  | 'reference_content'
  | 'correction'
  | 'additional_knowledge'
  | 'unverified';

export interface CatalogBlock {
  id: string;
  blockType:
    | 'paragraph'
    | 'heading'
    | 'list'
    | 'table'
    | 'callout'
    | 'analogy'
    | 'code'
    | 'diagram'
    | 'related_links';
  provenance?: CatalogProvenance;
  payload: Record<string, unknown>;
}

export interface CatalogSection {
  id: string;
  sectionKey: string;
  title: string;
  modeVisibility: 'both' | LearningMode;
  blocks: CatalogBlock[];
}

export interface CatalogConcept {
  id: string;
  slug: string;
  title: string;
  conceptType: 'service' | 'concept' | 'feature' | 'comparison' | 'glossary';
  category: string;
  difficulty: 'beginner' | 'intermediate';
  readiness: EditorialReadiness;
  sourceLectures: string;
  domainSlug: string;
  topicSlug: string;
  shortDescription: string;
  understandIntro: string;
  revisionSummary: string;
  keywords: string[];
  memoryTricks: string[];
  scenarioClues: { clue: string; answer: string }[];
  correctionsLog: { originalIssue: string; correction: string; source: string }[];
  verificationPending: string[];
  sections: CatalogSection[];
  relatedSlugs: string[];
  references: { label: string; type: string; url?: string; note: string }[];
}

export interface CatalogTopic {
  id: string;
  slug: string;
  domainId: string;
  title: string;
  description: string;
  learningObjectives: string[];
  sortOrder: number;
  conceptSlugs: string[];
}

export interface CatalogDomain {
  id: string;
  slug: string;
  pathSlug: string;
  title: string;
  examWeight: string;
  description: string;
  sortOrder: number;
}

export interface CatalogPath {
  id: string;
  slug: string;
  title: string;
  certificationCode: string;
  level: string;
  availability: 'featured' | 'upcoming';
  description: string;
}
