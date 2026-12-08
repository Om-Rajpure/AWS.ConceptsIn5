import crypto from 'node:crypto';
import {
  allCatalogConcepts,
  catalogDomains,
  catalogPaths,
  catalogTopics,
} from '@/modules/learning/editorial-catalog';
import { SERVER_QUESTION_BANK } from '@/modules/practice/question-bank.server';
import { ALL_GUIDED_LABS } from '@/modules/labs/labs-catalog';
import { ConflictError, NotFoundError, UnprocessableEntityError } from '@/lib/api/errors';
import { canTransitionConceptVersionStatus } from '@/lib/validation/content.schemas';
import { validateQuestionPublishInvariants } from '@/lib/validation/question.schemas';
import type {
  AdminUserUpdateInput,
  CreateTaxonomyInput,
  PlatformSettingsUpdateInput,
  StudioAssetRegisterInput,
  StudioConceptCreateInput,
  StudioConceptUpdateInput,
  StudioLabCreateInput,
  StudioLabUpdateInput,
  StudioQuestionCreateInput,
  StudioQuestionUpdateInput,
  UpdateTaxonomyInput,
} from '@/lib/validation/admin.schemas';
import type {
  PlatformSettingsMap,
  StudioAssetRecord,
  StudioAuditEntry,
  StudioConceptRecord,
  StudioConceptVersion,
  StudioDomainItem,
  StudioLabRecord,
  StudioPathItem,
  StudioQuestionRecord,
  StudioTopicItem,
  StudioUserRecord,
} from './studio.types';

interface StudioPreviewStoreState {
  paths: StudioPathItem[];
  domains: StudioDomainItem[];
  topics: StudioTopicItem[];
  concepts: StudioConceptRecord[];
  questions: StudioQuestionRecord[];
  labs: StudioLabRecord[];
  assets: StudioAssetRecord[];
  users: StudioUserRecord[];
  settings: PlatformSettingsMap;
  auditEvents: StudioAuditEntry[];
}

const DEFAULT_SETTINGS: PlatformSettingsMap = {
  public_signup_enabled: true,
  practice_immediate_feedback_enabled: true,
  require_lab_cleanup_verification: true,
  editorial_policy_notice:
    'All AWS learning assets and lab guides must align with official AWS docs; embedded YouTube screenshots are strictly prohibited.',
  default_practice_question_count: 10,
};

function buildInitialPreviewState(): StudioPreviewStoreState {
  const now = new Date().toISOString();

  const paths: StudioPathItem[] = catalogPaths.map((p, idx) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    certificationCode: p.certificationCode,
    level: p.level.toLowerCase() === 'intermediate' ? 'intermediate' : 'beginner',
    status: p.availability === 'featured' ? 'published' : 'draft',
    sortOrder: idx,
  }));

  const domains: StudioDomainItem[] = catalogDomains.map((d) => ({
    id: d.id,
    pathId: paths.find((p) => p.slug === d.pathSlug)?.id ?? paths[0]?.id ?? 'path-clf-c02',
    pathSlug: d.pathSlug,
    slug: d.slug,
    title: d.title,
    description: d.description,
    examWeight: d.examWeight,
    status: 'published',
    sortOrder: d.sortOrder,
  }));

  const topics: StudioTopicItem[] = catalogTopics.map((t) => ({
    id: t.id,
    domainId: t.domainId,
    slug: t.slug,
    title: t.title,
    description: t.description,
    learningObjectives: [...t.learningObjectives],
    status: 'published',
    sortOrder: t.sortOrder,
    conceptCount: t.conceptSlugs.length,
  }));

  const concepts: StudioConceptRecord[] = allCatalogConcepts.map((c) => {
    const versionStatus = c.readiness === 'reviewed_ready' ? 'published' : 'in_review';
    const conceptStatus = c.readiness === 'reviewed_ready' ? 'published' : 'draft';
    const ver: StudioConceptVersion = {
      versionId: `ver-${c.id}-v1`,
      versionNumber: 1,
      status: versionStatus,
      understandIntro: c.understandIntro,
      revisionSummary: c.revisionSummary,
      memoryTricks: [...c.memoryTricks],
      sourceLectures: c.sourceLectures,
      reviewNotes: null,
      changeSummary: 'Catalog editorial baseline v1',
      sections: structuredClone(c.sections),
      createdAt: now,
      updatedAt: now,
      publishedAt: versionStatus === 'published' ? now : null,
    };

    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      conceptType: c.conceptType,
      category: c.category,
      difficulty: c.difficulty,
      domainSlug: c.domainSlug,
      topicSlug: c.topicSlug,
      shortDescription: c.shortDescription,
      status: conceptStatus,
      currentVersionNumber: 1,
      versions: [ver],
      updatedAt: now,
    };
  });

  const questions: StudioQuestionRecord[] = SERVER_QUESTION_BANK.map((q) => ({
    questionId: q.questionId,
    questionVersionId: q.questionVersionId,
    questionCode: q.questionCode,
    questionType: q.questionType,
    versionNumber: 1,
    status: 'published',
    pathSlug: q.pathSlug,
    domainSlug: q.domainSlug,
    topicSlug: q.topicSlug,
    conceptSlug: q.conceptSlug,
    stem: q.stem,
    scenarioContext: q.scenarioContext,
    difficulty: q.difficulty,
    explanation: q.explanation,
    examDomainTag: q.domainTitle,
    sourceNote: q.sourceNote,
    verificationNotes: q.verificationNote ?? 'Reviewed against ConceptsIn5 AWS reference notes.',
    isOriginalPractice: true,
    options: q.options.map((o) => ({
      optionKey: o.key,
      optionText: o.text,
      isCorrect: o.isCorrect,
      optionExplanation: o.optionExplanation,
      sortOrder: o.sortOrder,
    })),
    updatedAt: now,
  }));

  const labs: StudioLabRecord[] = ALL_GUIDED_LABS.map((lab) => ({
    ...structuredClone(lab),
    status: lab.verificationStatus === 'draft_pending_lab_test' ? 'draft' : 'published',
    updatedAt: now,
  }));

  return {
    paths,
    domains,
    topics,
    concepts,
    questions,
    labs,
    assets: [],
    // Keep users empty in unconfigured preview so user counts are never fabricated
    users: [],
    settings: { ...DEFAULT_SETTINGS },
    auditEvents: [
      {
        id: 'audit-seed-1',
        actorUserId: 'system',
        actorLabel: 'Platform Baseline',
        action: 'studio.preview_initialized',
        entityType: 'platform',
        entityId: 'studio',
        summary: 'Initialized Admin Content Studio preview from reviewed ConceptsIn5 catalogs.',
        createdAt: now,
      },
    ],
  };
}

const globalForStudio = globalThis as unknown as {
  __conceptsIn5StudioPreview?: StudioPreviewStoreState;
};

export function getStudioPreviewState(): StudioPreviewStoreState {
  if (!globalForStudio.__conceptsIn5StudioPreview) {
    globalForStudio.__conceptsIn5StudioPreview = buildInitialPreviewState();
  }
  return globalForStudio.__conceptsIn5StudioPreview;
}

export function resetStudioPreviewStateForTests() {
  globalForStudio.__conceptsIn5StudioPreview = buildInitialPreviewState();
}

export function appendPreviewAudit(
  actorUserId: string,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
) {
  const store = getStudioPreviewState();
  store.auditEvents.unshift({
    id: crypto.randomUUID(),
    actorUserId,
    actorLabel: actorUserId === 'system' ? 'System' : `Admin (${actorUserId.slice(0, 8)})`,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (store.auditEvents.length > 100) {
    store.auditEvents.length = 100;
  }
}

export function createPreviewTaxonomyItem(actorId: string, input: CreateTaxonomyInput) {
  const store = getStudioPreviewState();
  if (input.kind === 'path') {
    if (store.paths.some((p) => p.slug === input.slug)) {
      throw new ConflictError(`Certification path slug "${input.slug}" already exists.`);
    }
    const item: StudioPathItem = {
      id: crypto.randomUUID(),
      slug: input.slug,
      title: input.title,
      description: input.description ?? '',
      certificationCode: input.certificationCode ?? null,
      level: input.level,
      status: input.status,
      sortOrder: input.sortOrder,
    };
    store.paths.push(item);
    appendPreviewAudit(actorId, 'taxonomy.path_created', 'certification_path', item.id, `Created path "${item.title}"`);
    return item;
  }

  if (input.kind === 'domain') {
    const parent = store.paths.find((p) => p.id === input.pathId || p.slug === input.pathId);
    if (!parent) throw new NotFoundError('Parent certification path not found.');
    if (store.domains.some((d) => d.pathId === parent.id && d.slug === input.slug)) {
      throw new ConflictError(`Domain slug "${input.slug}" already exists in this path.`);
    }
    const item: StudioDomainItem = {
      id: crypto.randomUUID(),
      pathId: parent.id,
      pathSlug: parent.slug,
      slug: input.slug,
      title: input.title,
      description: input.description ?? '',
      examWeight: input.examWeight ?? null,
      status: input.status,
      sortOrder: input.sortOrder,
    };
    store.domains.push(item);
    appendPreviewAudit(actorId, 'taxonomy.domain_created', 'domain', item.id, `Created domain "${item.title}"`);
    return item;
  }

  const domain = store.domains.find((d) => d.id === input.domainId || d.slug === input.domainId);
  if (!domain) throw new NotFoundError('Parent domain not found.');
  if (store.topics.some((t) => t.domainId === domain.id && t.slug === input.slug)) {
    throw new ConflictError(`Topic slug "${input.slug}" already exists in this domain.`);
  }
  const item: StudioTopicItem = {
    id: crypto.randomUUID(),
    domainId: domain.id,
    slug: input.slug,
    title: input.title,
    description: input.description ?? '',
    learningObjectives: input.learningObjectives,
    status: input.status,
    sortOrder: input.sortOrder,
    conceptCount: 0,
  };
  store.topics.push(item);
  appendPreviewAudit(actorId, 'taxonomy.topic_created', 'topic', item.id, `Created topic "${item.title}"`);
  return item;
}

export function updatePreviewTaxonomyItem(
  actorId: string,
  kind: 'path' | 'domain' | 'topic',
  itemId: string,
  input: UpdateTaxonomyInput,
) {
  const store = getStudioPreviewState();
  const list =
    kind === 'path' ? store.paths : kind === 'domain' ? store.domains : store.topics;
  const target = list.find((entry) => entry.id === itemId || entry.slug === itemId);
  if (!target) throw new NotFoundError(`${kind} item not found.`);

  if (input.title !== undefined) target.title = input.title;
  if (input.description !== undefined) target.description = input.description ?? '';
  if (input.sortOrder !== undefined) target.sortOrder = input.sortOrder;
  if (input.status !== undefined) target.status = input.status;

  if (kind === 'path') {
    const p = target as StudioPathItem;
    if (input.certificationCode !== undefined) p.certificationCode = input.certificationCode;
    if (input.level !== undefined) p.level = input.level;
  } else if (kind === 'domain') {
    const d = target as StudioDomainItem;
    if (input.examWeight !== undefined) d.examWeight = input.examWeight;
  } else {
    const t = target as StudioTopicItem;
    if (input.learningObjectives !== undefined) t.learningObjectives = input.learningObjectives;
  }

  appendPreviewAudit(actorId, `taxonomy.${kind}_updated`, kind, target.id, `Updated ${kind} "${target.title}"`);
  return target;
}

export function deletePreviewTaxonomyItem(
  actorId: string,
  kind: 'path' | 'domain' | 'topic',
  itemId: string,
) {
  const store = getStudioPreviewState();
  if (kind === 'path') {
    const idx = store.paths.findIndex((p) => p.id === itemId || p.slug === itemId);
    const path = idx >= 0 ? store.paths[idx] : undefined;
    if (!path) throw new NotFoundError('Certification path not found.');
    if (store.domains.some((d) => d.pathId === path.id)) {
      throw new ConflictError('Cannot delete path while domains still reference it.');
    }
    store.paths.splice(idx, 1);
    appendPreviewAudit(actorId, 'taxonomy.path_deleted', 'certification_path', path.id, `Deleted path "${path.title}"`);
    return { deletedId: path.id };
  }

  if (kind === 'domain') {
    const idx = store.domains.findIndex((d) => d.id === itemId || d.slug === itemId);
    const domain = idx >= 0 ? store.domains[idx] : undefined;
    if (!domain) throw new NotFoundError('Domain not found.');
    if (store.topics.some((t) => t.domainId === domain.id)) {
      throw new ConflictError('Cannot delete domain while topics still reference it.');
    }
    store.domains.splice(idx, 1);
    appendPreviewAudit(actorId, 'taxonomy.domain_deleted', 'domain', domain.id, `Deleted domain "${domain.title}"`);
    return { deletedId: domain.id };
  }

  const idx = store.topics.findIndex((t) => t.id === itemId || t.slug === itemId);
  const topic = idx >= 0 ? store.topics[idx] : undefined;
  if (!topic) throw new NotFoundError('Topic not found.');
  if (store.concepts.some((c) => c.topicSlug === topic.slug)) {
    throw new ConflictError('Cannot delete topic while concepts still reference it.');
  }
  store.topics.splice(idx, 1);
  appendPreviewAudit(actorId, 'taxonomy.topic_deleted', 'topic', topic.id, `Deleted topic "${topic.title}"`);
  return { deletedId: topic.id };
}

export function createPreviewConcept(actorId: string, input: StudioConceptCreateInput) {
  const store = getStudioPreviewState();
  if (store.concepts.some((c) => c.slug === input.slug)) {
    throw new ConflictError(`Concept slug "${input.slug}" already exists.`);
  }
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const v1: StudioConceptVersion = {
    versionId: crypto.randomUUID(),
    versionNumber: 1,
    status: 'draft',
    understandIntro: input.understandIntro ?? input.shortDescription,
    revisionSummary: input.revisionSummary ?? input.shortDescription,
    memoryTricks: input.memoryTricks ?? [],
    sourceLectures: input.sourceLectures ?? 'Original ConceptsIn5 Admin Draft',
    reviewNotes: null,
    changeSummary: 'Initial draft version',
    sections: (input.sections ?? []).map((sec, idx) => ({
      id: `${id}-sec-${idx + 1}`,
      sectionKey: sec.sectionKey,
      title: sec.title,
      modeVisibility: sec.modeVisibility,
      blocks: sec.blocks.map((blk, bIdx) => ({
        id: `${id}-sec-${idx + 1}-blk-${bIdx + 1}`,
        blockType: blk.blockType === 'image' ? 'diagram' : blk.blockType,
        payload: blk.payload as Record<string, unknown>,
      })),
    })),
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
  };

  const concept: StudioConceptRecord = {
    id,
    slug: input.slug,
    title: input.title,
    conceptType: input.conceptType,
    category: input.category ?? 'Core AWS',
    difficulty: input.difficulty,
    domainSlug: input.domainSlug ?? 'cloud-technology-and-services',
    topicSlug: input.topicSlug ?? 'compute-ec2-lambda',
    shortDescription: input.shortDescription,
    status: 'draft',
    currentVersionNumber: 1,
    versions: [v1],
    updatedAt: now,
  };

  store.concepts.unshift(concept);
  appendPreviewAudit(actorId, 'concept.created', 'concept', concept.id, `Created concept draft "${concept.title}"`);
  return concept;
}

export function updatePreviewConcept(
  actorId: string,
  conceptIdOrSlug: string,
  input: StudioConceptUpdateInput,
) {
  const store = getStudioPreviewState();
  const concept = store.concepts.find((c) => c.id === conceptIdOrSlug || c.slug === conceptIdOrSlug);
  if (!concept) throw new NotFoundError('Concept not found.');

  const now = new Date().toISOString();
  const activeVer = concept.versions[0];
  if (!activeVer) throw new NotFoundError('No concept version found.');

  if (input.workflowAction === 'create_new_version') {
    const nextNum = Math.max(...concept.versions.map((v) => v.versionNumber)) + 1;
    const clone: StudioConceptVersion = {
      ...structuredClone(activeVer),
      versionId: crypto.randomUUID(),
      versionNumber: nextNum,
      status: 'draft',
      reviewNotes: null,
      changeSummary: input.changeSummary ?? `Draft v${nextNum}`,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
    };
    concept.versions.unshift(clone);
    concept.updatedAt = now;
    appendPreviewAudit(actorId, 'concept_version.created', 'concept', concept.id, `Created version v${nextNum} for "${concept.title}"`);
    return concept;
  }

  if (input.workflowAction === 'unpublish') {
    concept.status = 'draft';
    if (activeVer.status === 'published') {
      const nextNum = Math.max(...concept.versions.map((v) => v.versionNumber)) + 1;
      activeVer.status = 'superseded';
      const reopened: StudioConceptVersion = {
        ...structuredClone(activeVer),
        versionId: crypto.randomUUID(),
        versionNumber: nextNum,
        status: 'draft',
        changeSummary: 'Unpublished to draft for revisions',
        createdAt: now,
        updatedAt: now,
        publishedAt: null,
      };
      concept.versions.unshift(reopened);
    }
    concept.updatedAt = now;
    appendPreviewAudit(actorId, 'concept.unpublished', 'concept', concept.id, `Unpublished "${concept.title}" back to draft`);
    return concept;
  }

  // Immutable protection: editing content fields when latest version is already published must reject unless creating a new version
  const hasContentEdits =
    input.understandIntro !== undefined ||
    input.revisionSummary !== undefined ||
    input.sections !== undefined ||
    input.memoryTricks !== undefined;

  if (hasContentEdits && activeVer.status === 'published') {
    throw new ConflictError(
      'Published concept versions are immutable. Create a new draft version before editing content.',
    );
  }

  if (input.title !== undefined) concept.title = input.title;
  if (input.conceptType !== undefined) concept.conceptType = input.conceptType;
  if (input.category !== undefined) concept.category = input.category ?? concept.category;
  if (input.difficulty !== undefined && input.difficulty !== null) {
    concept.difficulty = input.difficulty;
  }
  if (input.domainSlug !== undefined) concept.domainSlug = input.domainSlug;
  if (input.topicSlug !== undefined) concept.topicSlug = input.topicSlug;
  if (input.shortDescription !== undefined) {
    concept.shortDescription = input.shortDescription ?? concept.shortDescription;
  }

  if (input.understandIntro !== undefined) activeVer.understandIntro = input.understandIntro;
  if (input.revisionSummary !== undefined) activeVer.revisionSummary = input.revisionSummary;
  if (input.memoryTricks !== undefined) activeVer.memoryTricks = input.memoryTricks;
  if (input.sourceLectures !== undefined) activeVer.sourceLectures = input.sourceLectures;
  if (input.changeSummary !== undefined) activeVer.changeSummary = input.changeSummary;
  if (input.sections !== undefined) {
    activeVer.sections = input.sections.map((sec, idx) => ({
      id: `${concept.id}-v${activeVer.versionNumber}-sec-${idx + 1}`,
      sectionKey: sec.sectionKey,
      title: sec.title,
      modeVisibility: sec.modeVisibility,
      blocks: sec.blocks.map((blk, bIdx) => ({
        id: `${concept.id}-v${activeVer.versionNumber}-sec-${idx + 1}-blk-${bIdx + 1}`,
        blockType: blk.blockType === 'image' ? 'diagram' : blk.blockType,
        payload: blk.payload as Record<string, unknown>,
      })),
    }));
  }

  if (input.workflowAction && input.workflowAction !== 'save_draft') {
    const mapActionToTarget = {
      submit_review: 'in_review',
      approve: 'approved',
      request_changes: 'changes_requested',
      reject: 'rejected',
      publish: 'published',
    } as const;

    const targetStatus = mapActionToTarget[input.workflowAction];
    if (!canTransitionConceptVersionStatus(activeVer.status, targetStatus)) {
      throw new ConflictError(
        `Invalid workflow transition from "${activeVer.status}" to "${targetStatus}".`,
      );
    }

    if (targetStatus === 'published') {
      for (const v of concept.versions) {
        if (v.versionId !== activeVer.versionId && v.status === 'published') {
          v.status = 'superseded';
        }
      }
      activeVer.status = 'published';
      activeVer.publishedAt = now;
      concept.status = 'published';
      concept.currentVersionNumber = activeVer.versionNumber;
      appendPreviewAudit(actorId, 'concept_version.published', 'concept_version', activeVer.versionId, `Published "${concept.title}" v${activeVer.versionNumber}`);
    } else {
      activeVer.status = targetStatus;
      if (input.reviewNotes) activeVer.reviewNotes = input.reviewNotes;
      appendPreviewAudit(actorId, `concept_version.${targetStatus}`, 'concept_version', activeVer.versionId, `Moved "${concept.title}" v${activeVer.versionNumber} to ${targetStatus}`);
    }
  } else {
    appendPreviewAudit(actorId, 'concept.updated', 'concept', concept.id, `Saved edits to "${concept.title}"`);
  }

  activeVer.updatedAt = now;
  concept.updatedAt = now;
  return concept;
}

export function deletePreviewConcept(actorId: string, conceptIdOrSlug: string) {
  const store = getStudioPreviewState();
  const idx = store.concepts.findIndex((c) => c.id === conceptIdOrSlug || c.slug === conceptIdOrSlug);
  const removed = idx >= 0 ? store.concepts[idx] : undefined;
  if (!removed) throw new NotFoundError('Concept not found.');
  store.concepts.splice(idx, 1);
  appendPreviewAudit(actorId, 'concept.deleted', 'concept', removed.id, `Deleted concept "${removed.title}"`);
  return { deletedId: removed.id };
}

export function createPreviewQuestion(actorId: string, input: StudioQuestionCreateInput) {
  const store = getStudioPreviewState();
  const issues = validateQuestionPublishInvariants({
    questionType: input.questionType,
    explanation: input.explanation,
    options: input.options.map((o) => ({ is_correct: o.isCorrect })),
  });
  if (issues.length > 0) {
    throw new UnprocessableEntityError(issues.join(' '));
  }

  const now = new Date().toISOString();
  const questionId = crypto.randomUUID();
  const question: StudioQuestionRecord = {
    questionId,
    questionVersionId: crypto.randomUUID(),
    questionCode: input.questionCode ?? `Q-ADM-${Date.now().toString().slice(-5)}`,
    questionType: input.questionType,
    versionNumber: 1,
    status: 'draft',
    pathSlug: input.pathSlug,
    domainSlug: input.domainSlug,
    topicSlug: input.topicSlug,
    conceptSlug: input.conceptSlug ?? null,
    stem: input.stem,
    scenarioContext: input.scenarioContext ?? null,
    difficulty: input.difficulty,
    explanation: input.explanation,
    examDomainTag: input.examDomainTag ?? input.domainSlug,
    sourceNote: input.sourceNote ?? 'Original ConceptsIn5 Admin Question',
    verificationNotes: input.verificationNotes ?? 'Draft pending editorial verification.',
    isOriginalPractice: true,
    options: input.options.map((o) => ({
      optionKey: o.optionKey,
      optionText: o.optionText,
      isCorrect: o.isCorrect,
      optionExplanation: o.optionExplanation ?? '',
      sortOrder: o.sortOrder,
    })),
    updatedAt: now,
  };

  store.questions.unshift(question);
  appendPreviewAudit(actorId, 'question.created', 'question', questionId, `Created ${question.questionType} question "${question.questionCode}"`);
  return question;
}

export function updatePreviewQuestion(
  actorId: string,
  questionId: string,
  input: StudioQuestionUpdateInput,
) {
  const store = getStudioPreviewState();
  const q = store.questions.find(
    (entry) => entry.questionId === questionId || entry.questionVersionId === questionId,
  );
  if (!q) throw new NotFoundError('Question not found.');

  const now = new Date().toISOString();

  if (input.action === 'create_new_version') {
    q.versionNumber += 1;
    q.questionVersionId = crypto.randomUUID();
    q.status = 'draft';
    q.updatedAt = now;
    appendPreviewAudit(actorId, 'question_version.created', 'question', q.questionId, `Created draft v${q.versionNumber} for ${q.questionCode}`);
    return q;
  }

  if (input.action === 'unpublish') {
    q.status = 'draft';
    q.updatedAt = now;
    appendPreviewAudit(actorId, 'question.unpublished', 'question', q.questionId, `Unpublished question ${q.questionCode} to draft`);
    return q;
  }

  if (q.status === 'published' && !input.action) {
    throw new ConflictError('Published question versions are immutable. Unpublish or create a new version first.');
  }

  if (input.stem !== undefined) q.stem = input.stem;
  if (input.scenarioContext !== undefined) q.scenarioContext = input.scenarioContext;
  if (input.questionType !== undefined) q.questionType = input.questionType;
  if (input.domainSlug !== undefined) q.domainSlug = input.domainSlug;
  if (input.topicSlug !== undefined) q.topicSlug = input.topicSlug;
  if (input.conceptSlug !== undefined) q.conceptSlug = input.conceptSlug;
  if (input.difficulty !== undefined) q.difficulty = input.difficulty;
  if (input.explanation !== undefined) q.explanation = input.explanation;
  if (input.examDomainTag !== undefined && input.examDomainTag !== null) {
    q.examDomainTag = input.examDomainTag;
  }
  if (input.sourceNote !== undefined) q.sourceNote = input.sourceNote;
  if (input.verificationNotes !== undefined) q.verificationNotes = input.verificationNotes;
  if (input.options !== undefined) {
    const issues = validateQuestionPublishInvariants({
      questionType: q.questionType,
      explanation: q.explanation,
      options: input.options.map((o) => ({ is_correct: o.isCorrect })),
    });
    if (issues.length > 0) throw new UnprocessableEntityError(issues.join(' '));
    q.options = input.options.map((o) => ({
      optionKey: o.optionKey,
      optionText: o.optionText,
      isCorrect: o.isCorrect,
      optionExplanation: o.optionExplanation ?? '',
      sortOrder: o.sortOrder,
    }));
  }

  if (input.action === 'submit_review') {
    q.status = 'in_review';
  } else if (input.action === 'approve') {
    q.status = 'approved';
  } else if (input.action === 'publish') {
    const issues = validateQuestionPublishInvariants({
      questionType: q.questionType,
      explanation: q.explanation,
      options: q.options.map((o) => ({ is_correct: o.isCorrect })),
    });
    if (issues.length > 0) throw new UnprocessableEntityError(issues.join(' '));
    q.status = 'published';
  }

  q.updatedAt = now;
  appendPreviewAudit(actorId, `question.${input.action ?? 'updated'}`, 'question', q.questionId, `Updated question ${q.questionCode} (${q.status})`);
  return q;
}

export function deletePreviewQuestion(actorId: string, questionId: string) {
  const store = getStudioPreviewState();
  const idx = store.questions.findIndex((q) => q.questionId === questionId);
  const removed = idx >= 0 ? store.questions[idx] : undefined;
  if (!removed) throw new NotFoundError('Question not found.');
  store.questions.splice(idx, 1);
  appendPreviewAudit(actorId, 'question.deleted', 'question', removed.questionId, `Deleted question ${removed.questionCode}`);
  return { deletedId: removed.questionId };
}

export function createPreviewLab(actorId: string, input: StudioLabCreateInput) {
  const store = getStudioPreviewState();
  if (store.labs.some((l) => l.slug === input.slug)) {
    throw new ConflictError(`Guided lab slug "${input.slug}" already exists.`);
  }
  const domain = store.domains.find((d) => d.slug === input.domainSlug);
  const topic = store.topics.find((t) => t.slug === input.topicSlug);
  const now = new Date().toISOString();

  const lab: StudioLabRecord = {
    id: crypto.randomUUID(),
    slug: input.slug,
    title: input.title,
    summary: input.summary,
    pathSlug: input.pathSlug,
    domainSlug: input.domainSlug,
    domainTitle: domain?.title ?? input.domainSlug,
    topicSlug: input.topicSlug,
    topicTitle: topic?.title ?? input.topicSlug,
    relatedConceptSlug: input.relatedConceptSlug,
    sourceLectures: input.sourceLectures,
    awsServices: input.awsServices,
    requiredResources: input.requiredResources,
    difficulty: input.difficulty,
    estimatedMinutes: input.estimatedMinutes,
    // Always prohibit auto-verified_tested on creation
    verificationStatus:
      input.verificationStatus === 'verified_reference_pending_lab_test'
        ? 'verified_reference_pending_lab_test'
        : 'draft_pending_lab_test',
    verificationNote: input.verificationNote,
    costWarning: input.costWarning,
    safetyRules: input.safetyRules,
    learningObjectives: input.learningObjectives,
    prerequisites: input.prerequisites,
    diagramId: input.diagramId,
    diagramTitle: input.diagramTitle,
    diagramCaption: input.diagramCaption,
    steps: input.steps.map((s, idx) => ({ ...s, stepNumber: idx + 1 })),
    troubleshooting: input.troubleshooting,
    cleanupChecklist: input.cleanupChecklist,
    officialReferences: input.officialReferences,
    sortOrder: input.sortOrder,
    status: 'draft',
    updatedAt: now,
  };

  store.labs.unshift(lab);
  appendPreviewAudit(actorId, 'lab.created', 'lab', lab.id, `Created guided lab "${lab.title}"`);
  return lab;
}

export function updatePreviewLab(actorId: string, labIdOrSlug: string, input: StudioLabUpdateInput) {
  const store = getStudioPreviewState();
  const lab = store.labs.find((l) => l.id === labIdOrSlug || l.slug === labIdOrSlug);
  if (!lab) throw new NotFoundError('Guided lab not found.');

  if (
    input.verificationStatus === 'verified_tested' &&
    lab.verificationStatus !== 'verified_tested' &&
    input.manualAwsExecutionConfirmed !== true
  ) {
    throw new UnprocessableEntityError(
      'Cannot mark a lab as verified_tested without explicit confirmation that all steps were tested in a real AWS account.',
    );
  }

  if (input.title !== undefined) lab.title = input.title;
  if (input.summary !== undefined) lab.summary = input.summary;
  if (input.domainSlug !== undefined) {
    lab.domainSlug = input.domainSlug;
    lab.domainTitle = store.domains.find((d) => d.slug === input.domainSlug)?.title ?? input.domainSlug;
  }
  if (input.topicSlug !== undefined) {
    lab.topicSlug = input.topicSlug;
    lab.topicTitle = store.topics.find((t) => t.slug === input.topicSlug)?.title ?? input.topicSlug;
  }
  if (input.relatedConceptSlug !== undefined) lab.relatedConceptSlug = input.relatedConceptSlug;
  if (input.awsServices !== undefined) lab.awsServices = input.awsServices;
  if (input.requiredResources !== undefined) lab.requiredResources = input.requiredResources;
  if (input.difficulty !== undefined) lab.difficulty = input.difficulty;
  if (input.estimatedMinutes !== undefined) lab.estimatedMinutes = input.estimatedMinutes;
  if (input.verificationStatus !== undefined) lab.verificationStatus = input.verificationStatus;
  if (input.verificationNote !== undefined) lab.verificationNote = input.verificationNote;
  if (input.costWarning !== undefined) lab.costWarning = input.costWarning;
  if (input.safetyRules !== undefined) lab.safetyRules = input.safetyRules;
  if (input.learningObjectives !== undefined) lab.learningObjectives = input.learningObjectives;
  if (input.prerequisites !== undefined) lab.prerequisites = input.prerequisites;
  if (input.steps !== undefined) {
    lab.steps = input.steps.map((s, idx) => ({ ...s, stepNumber: idx + 1 }));
  }
  if (input.troubleshooting !== undefined) lab.troubleshooting = input.troubleshooting;
  if (input.cleanupChecklist !== undefined) lab.cleanupChecklist = input.cleanupChecklist;
  if (input.status !== undefined) lab.status = input.status;

  lab.updatedAt = new Date().toISOString();
  appendPreviewAudit(actorId, 'lab.updated', 'lab', lab.id, `Updated guided lab "${lab.title}" (${lab.status})`);
  return lab;
}

export function deletePreviewLab(actorId: string, labIdOrSlug: string) {
  const store = getStudioPreviewState();
  const idx = store.labs.findIndex((l) => l.id === labIdOrSlug || l.slug === labIdOrSlug);
  const removed = idx >= 0 ? store.labs[idx] : undefined;
  if (!removed) throw new NotFoundError('Guided lab not found.');
  store.labs.splice(idx, 1);
  appendPreviewAudit(actorId, 'lab.deleted', 'lab', removed.id, `Deleted guided lab "${removed.title}"`);
  return { deletedId: removed.id };
}

export function registerPreviewAsset(actorId: string, input: StudioAssetRegisterInput) {
  const store = getStudioPreviewState();
  const safeName = input.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '-');
  const asset: StudioAssetRecord = {
    id: crypto.randomUUID(),
    bucketName: input.bucketName,
    objectPath: `${input.assetType}/${Date.now()}-${safeName}`,
    assetType: input.assetType,
    mimeType: input.mimeType,
    fileSizeBytes: input.fileSizeBytes,
    originalFilename: input.originalFilename,
    altText: input.altText,
    description: input.description ?? null,
    visibility: input.bucketName === 'public-learning-assets' ? 'public' : 'private',
    noYoutubeScreenshotsAttested: input.noYoutubeScreenshotsAttested,
    createdAt: new Date().toISOString(),
  };
  store.assets.unshift(asset);
  appendPreviewAudit(actorId, 'asset.uploaded', 'media_asset', asset.id, `Registered ${asset.assetType} asset "${asset.originalFilename}"`);
  return asset;
}

export function deletePreviewAsset(actorId: string, assetId: string) {
  const store = getStudioPreviewState();
  const idx = store.assets.findIndex((a) => a.id === assetId);
  const removed = idx >= 0 ? store.assets[idx] : undefined;
  if (!removed) throw new NotFoundError('Media asset not found.');
  store.assets.splice(idx, 1);
  appendPreviewAudit(actorId, 'asset.deleted', 'media_asset', removed.id, `Deleted asset "${removed.originalFilename}"`);
  return { deletedId: removed.id };
}

export function updatePreviewUser(
  actorId: string,
  targetUserId: string,
  input: AdminUserUpdateInput,
) {
  if (actorId === targetUserId && (input.role === 'user' || input.accountStatus === 'suspended')) {
    throw new ConflictError('Administrators cannot demote or suspend their own active admin account.');
  }
  const store = getStudioPreviewState();
  const user = store.users.find((u) => u.userId === targetUserId);
  if (!user) throw new NotFoundError('User account not found.');

  if (input.role !== undefined) user.role = input.role;
  if (input.accountStatus !== undefined) user.accountStatus = input.accountStatus;

  appendPreviewAudit(
    actorId,
    'user.access_updated',
    'user',
    targetUserId,
    `Updated ${user.email}: role=${user.role}, status=${user.accountStatus}`,
  );
  return user;
}

export function updatePreviewSettings(actorId: string, input: PlatformSettingsUpdateInput) {
  const store = getStudioPreviewState();
  store.settings = { ...store.settings, ...input };
  appendPreviewAudit(
    actorId,
    'platform_settings.updated',
    'platform_settings',
    'global',
    `Updated platform settings (${Object.keys(input).join(', ')})`,
  );
  return store.settings;
}
