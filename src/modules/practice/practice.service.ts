import crypto from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError,
  ValidationError,
} from '@/lib/api/errors';
import { executeWithIdempotency } from '@/lib/api/idempotency';
import { requireUser } from '@/lib/auth/require-user';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';
import {
  allCatalogConcepts,
  catalogDomains,
  catalogPaths,
  catalogTopics,
} from '@/modules/learning/editorial-catalog';
import type { z } from 'zod';
import type {
  createPracticeSessionSchema,
  finalizePracticeSessionSchema,
  saveDraftSelectionSchema,
  submitSingleResponseSchema,
} from '@/lib/validation/practice.schemas';
import {
  calculateSessionResults,
  gradeQuestionResponse,
  PRACTICE_SCORE_DISCLAIMER,
  toQuestionFeedbackDto,
  toSafeQuestionDto,
} from './grading.service';
import type {
  PracticeAnalyticsDto,
  PracticeAvailabilityDto,
  PracticeDifficulty,
  PracticeFeedbackMode,
  PracticeQuestionType,
  PracticeResultsDto,
  PracticeSessionStateDto,
  PracticeSessionStatus,
  QuestionFeedbackDto,
} from './practice.types';
import {
  CLF_C02_OFFICIAL_WEIGHTS,
  filterServerQuestions,
  getAllServerQuestions,
  getCurrentServerQuestionByQuestionId,
  getServerQuestionVersionById,
  type ServerQuestionRecord,
} from './question-bank.server';

if (typeof window !== 'undefined') {
  throw new Error('practice.service must never be imported in browser code.');
}

export const PREVIEW_PRACTICE_COOKIE = 'concepts_practice_owner';

type CreateSessionInput = z.infer<typeof createPracticeSessionSchema>;
type SubmitResponseInput = z.infer<typeof submitSingleResponseSchema>;
type SaveDraftInput = z.infer<typeof saveDraftSelectionSchema>;
type FinalizeSessionInput = z.infer<typeof finalizePracticeSessionSchema>;

export interface PracticeActor {
  mode: 'supabase' | 'server_preview';
  ownerId: string;
}

interface PreviewStoredSession {
  id: string;
  ownerId: string;
  sessionType: 'practice' | 'mock';
  selectionType: string;
  selectionLabel: string;
  feedbackMode: PracticeFeedbackMode;
  status: PracticeSessionStatus;
  startedAt: string;
  submittedAt: string | null;
  durationSeconds: number | null;
  questionSnapshots: ServerQuestionRecord[];
  gradedFeedbackByVersionId: Map<string, QuestionFeedbackDto>;
  draftSelectionsByVersionId: Map<string, string[]>;
  markedQuestionVersionIds: Set<string>;
  cachedResults: PracticeResultsDto | null;
}

const previewSessions = new Map<string, PreviewStoredSession>();
const previewIdempotency = new Map<
  string,
  { requestHash: string; status: number; body: unknown }
>();

export function clearPreviewPracticeStoreForTest(): void {
  previewSessions.clear();
  previewIdempotency.clear();
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Samples questions proportionally across CLF-C02 exam domains when mixed/path mode is requested.
 */
export function selectBalancedQuestions<T extends { domainSlug: string }>(
  eligible: readonly T[],
  requestedCount: number,
  useWeightedDistribution: boolean,
): T[] {
  const count = Math.min(requestedCount, eligible.length);
  if (count <= 0) return [];

  if (!useWeightedDistribution) {
    return shuffleInPlace([...eligible]).slice(0, count);
  }

  const buckets = new Map<string, T[]>();
  for (const q of eligible) {
    const list = buckets.get(q.domainSlug) ?? [];
    list.push(q);
    buckets.set(q.domainSlug, list);
  }
  for (const list of buckets.values()) {
    shuffleInPlace(list);
  }

  const picked: T[] = [];
  const pickedSet = new Set<T>();

  for (const weight of CLF_C02_OFFICIAL_WEIGHTS) {
    const bucket = buckets.get(weight.domainSlug) ?? [];
    const target = Math.max(
      bucket.length > 0 && count >= 4 ? 1 : 0,
      Math.round((weight.officialWeightPercent / 100) * count),
    );
    const take = bucket.slice(0, target);
    for (const item of take) {
      if (picked.length < count && !pickedSet.has(item)) {
        picked.push(item);
        pickedSet.add(item);
      }
    }
  }

  if (picked.length < count) {
    const remaining = shuffleInPlace(eligible.filter((q) => !pickedSet.has(q)));
    for (const item of remaining) {
      if (picked.length >= count) break;
      picked.push(item);
      pickedSet.add(item);
    }
  }

  return shuffleInPlace(picked).slice(0, count);
}

function buildSelectionLabel(input: CreateSessionInput): string {
  if (input.selectionType === 'retry_incorrect') {
    return 'Retry Incorrect Questions';
  }
  if (input.selectionType === 'domain' && input.domainSlug) {
    return (
      catalogDomains.find((d) => d.slug === input.domainSlug)?.title ??
      `Domain: ${input.domainSlug}`
    );
  }
  if (input.selectionType === 'topic' && input.topicSlug) {
    return (
      catalogTopics.find((t) => t.slug === input.topicSlug)?.title ??
      `Topic: ${input.topicSlug}`
    );
  }
  if (input.selectionType === 'concept' && input.conceptSlug) {
    return (
      allCatalogConcepts.find((c) => c.slug === input.conceptSlug)?.title ??
      `Concept: ${input.conceptSlug}`
    );
  }
  if (input.selectionType === 'path' && input.pathSlug) {
    return (
      catalogPaths.find((p) => p.slug === input.pathSlug)?.title ??
      `Path: ${input.pathSlug}`
    );
  }
  return 'Mixed CLF-C02 Practice';
}

export async function resolvePracticeActor(cookieOwnerId?: string): Promise<PracticeActor> {
  if (isSupabaseConfigured()) {
    const actor = await requireUser();
    return { mode: 'supabase', ownerId: actor.userId };
  }
  return {
    mode: 'server_preview',
    ownerId: cookieOwnerId || crypto.randomUUID(),
  };
}

// =====================================================================
// 1. PRACTICE AVAILABILITY
// =====================================================================

export async function getPracticeAvailability(): Promise<PracticeAvailabilityDto> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const [
        { data: safeQs },
        { data: dbPaths },
        { data: dbDomains },
        { data: dbTopics },
        { data: qTopicMaps },
      ] = await Promise.all([
        supabase
          .from('safe_published_questions')
          .select('question_id, question_version_id, difficulty, exam_domain_tag'),
        supabase
          .from('certification_paths')
          .select('id, slug, title, certification_code, status')
          .eq('status', 'published')
          .order('sort_order', { ascending: true }),
        supabase
          .from('domains')
          .select('id, slug, title, exam_weight_percent, path_id')
          .order('sort_order', { ascending: true }),
        supabase
          .from('topics')
          .select('id, slug, title, domain_id')
          .order('sort_order', { ascending: true }),
        supabase
          .from('question_topic_map')
          .select('question_id, topic_id'),
      ]);

      const questions = safeQs ?? [];
      const qToTopic = new Map<string, string[]>();
      for (const m of qTopicMaps ?? []) {
        const list = qToTopic.get(m.question_id) ?? [];
        list.push(m.topic_id);
        qToTopic.set(m.question_id, list);
      }

      const topicToDomain = new Map<string, string>();
      const domainSlugById = new Map<string, string>();
      for (const d of dbDomains ?? []) {
        domainSlugById.set(d.id, d.slug);
      }
      for (const t of dbTopics ?? []) {
        topicToDomain.set(t.id, t.domain_id);
      }

      const domainCounts = new Map<string, number>();
      const topicCounts = new Map<string, number>();
      let easy = 0;
      let medium = 0;
      let hard = 0;

      for (const q of questions) {
        if (q.difficulty === 'easy') easy += 1;
        else if (q.difficulty === 'medium') medium += 1;
        else hard += 1;

        const tids = qToTopic.get(q.question_id) ?? [];
        const seenDomains = new Set<string>();
        for (const tid of tids) {
          topicCounts.set(tid, (topicCounts.get(tid) ?? 0) + 1);
          const did = topicToDomain.get(tid);
          if (did && !seenDomains.has(did)) {
            seenDomains.add(did);
            domainCounts.set(did, (domainCounts.get(did) ?? 0) + 1);
          }
        }
      }

      const total = questions.length;
      return {
        source: 'supabase',
        totalQuestions: total,
        officialWeights: CLF_C02_OFFICIAL_WEIGHTS.map((w) => {
          const matchedDomain = (dbDomains ?? []).find((d) => d.slug === w.domainSlug);
          const count = matchedDomain ? (domainCounts.get(matchedDomain.id) ?? 0) : 0;
          return {
            domainSlug: w.domainSlug,
            domainTitle: w.domainTitle,
            officialWeightPercent: w.officialWeightPercent,
            questionCount: count,
            sharePercent: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0,
          };
        }),
        paths: (dbPaths ?? []).map((p) => ({
          slug: p.slug,
          title: p.title,
          certificationCode: p.certification_code ?? p.slug.toUpperCase(),
          availability: p.slug === 'aws-cloud-practitioner-clf-c02' ? 'featured' : 'upcoming',
          questionCount: p.slug === 'aws-cloud-practitioner-clf-c02' ? total : 0,
        })),
        domains: (dbDomains ?? []).map((d) => ({
          id: d.id,
          slug: d.slug,
          title: d.title,
          examWeight: `${d.exam_weight_percent ?? 0}%`,
          questionCount: domainCounts.get(d.id) ?? 0,
        })),
        topics: (dbTopics ?? []).map((t) => ({
          id: t.id,
          slug: t.slug,
          domainSlug: domainSlugById.get(t.domain_id) ?? '',
          title: t.title,
          questionCount: topicCounts.get(t.id) ?? 0,
        })),
        concepts: allCatalogConcepts.map((c) => ({
          slug: c.slug,
          title: c.title,
          topicSlug: c.topicSlug,
          domainSlug: c.domainSlug,
          readiness: c.readiness,
          questionCount: 0,
        })),
        difficulties: { easy, medium, hard },
      };
    }
  }

  const all = getAllServerQuestions();
  const total = all.length;

  return {
    source: 'server_catalog',
    totalQuestions: total,
    officialWeights: CLF_C02_OFFICIAL_WEIGHTS.map((w) => {
      const count = all.filter((q) => q.domainSlug === w.domainSlug).length;
      return {
        domainSlug: w.domainSlug,
        domainTitle: w.domainTitle,
        officialWeightPercent: w.officialWeightPercent,
        questionCount: count,
        sharePercent: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0,
      };
    }),
    paths: catalogPaths.map((p) => ({
      slug: p.slug,
      title: p.title,
      certificationCode: p.certificationCode,
      availability: p.availability,
      questionCount: all.filter((q) => q.pathSlug === p.slug).length,
    })),
    domains: catalogDomains.map((d) => ({
      id: d.id,
      slug: d.slug,
      title: d.title,
      examWeight: d.examWeight,
      questionCount: all.filter((q) => q.domainSlug === d.slug).length,
    })),
    topics: catalogTopics.map((t) => ({
      id: t.id,
      slug: t.slug,
      domainSlug: catalogDomains.find((d) => d.id === t.domainId)?.slug ?? '',
      title: t.title,
      questionCount: all.filter((q) => q.topicSlug === t.slug).length,
    })),
    concepts: allCatalogConcepts.map((c) => ({
      slug: c.slug,
      title: c.title,
      topicSlug: c.topicSlug,
      domainSlug: c.domainSlug,
      readiness: c.readiness,
      questionCount: all.filter((q) => q.conceptSlug === c.slug).length,
    })),
    difficulties: {
      easy: all.filter((q) => q.difficulty === 'easy').length,
      medium: all.filter((q) => q.difficulty === 'medium').length,
      hard: all.filter((q) => q.difficulty === 'hard').length,
    },
  };
}

// =====================================================================
// 2. SUPABASE DB HELPERS (FOR LIVE CONFIGURED MODE)
// =====================================================================

async function loadSupabaseQuestionRecordsByVersionIds(
  adminClient: SupabaseClient,
  versionIds: readonly string[],
): Promise<Map<string, ServerQuestionRecord>> {
  const result = new Map<string, ServerQuestionRecord>();
  if (versionIds.length === 0) return result;

  const { data: versions, error: vErr } = await adminClient
    .from('question_versions')
    .select(
      'id, question_id, version_number, stem, scenario_context, difficulty, explanation, exam_domain_tag, source_note, is_original_practice, questions(id, question_type, question_code), question_options(id, option_key, option_text, is_correct, option_explanation, sort_order)',
    )
    .in('id', [...versionIds]);

  if (vErr) throw vErr;

  const qIds = Array.from(new Set((versions ?? []).map((v) => v.question_id)));
  const { data: topicMaps } =
    qIds.length > 0
      ? await adminClient
          .from('question_topic_map')
          .select('question_id, is_primary, topics(slug, title, domains(slug, title))')
          .in('question_id', qIds)
      : { data: [] };

  const metaByQuestionId = new Map<
    string,
    { domainSlug: string; domainTitle: string; topicSlug: string; topicTitle: string }
  >();
  for (const tm of topicMaps ?? []) {
    const topicRel = Array.isArray(tm.topics) ? tm.topics[0] : tm.topics;
    const domainRel = topicRel?.domains
      ? Array.isArray(topicRel.domains)
        ? topicRel.domains[0]
        : topicRel.domains
      : null;

    if (!metaByQuestionId.has(tm.question_id) || tm.is_primary) {
      metaByQuestionId.set(tm.question_id, {
        domainSlug: domainRel?.slug ?? 'cloud-concepts',
        domainTitle: domainRel?.title ?? 'AWS Cloud Concepts',
        topicSlug: topicRel?.slug ?? 'general',
        topicTitle: topicRel?.title ?? 'Practice Topic',
      });
    }
  }

  for (const v of versions ?? []) {
    const qRel = Array.isArray(v.questions) ? v.questions[0] : v.questions;
    const meta = metaByQuestionId.get(v.question_id) ?? {
      domainSlug: 'cloud-concepts',
      domainTitle: v.exam_domain_tag ?? 'AWS CLF-C02',
      topicSlug: 'general',
      topicTitle: 'Practice Topic',
    };
    const opts = (v.question_options ?? []).map((o) => ({
      id: o.id,
      key: o.option_key as 'A' | 'B' | 'C' | 'D' | 'E',
      text: o.option_text,
      isCorrect: o.is_correct,
      optionExplanation: o.option_explanation ?? '',
      sortOrder: o.sort_order,
    }));

    result.set(v.id, {
      questionId: v.question_id,
      questionVersionId: v.id,
      versionNumber: v.version_number,
      questionCode: qRel?.question_code ?? `Q-${v.question_id.slice(0, 6)}`,
      questionType: (qRel?.question_type ?? 'mcq_single') as PracticeQuestionType,
      stem: v.stem,
      scenarioContext: v.scenario_context,
      difficulty: (v.difficulty ?? 'medium') as PracticeDifficulty,
      pathSlug: 'aws-cloud-practitioner-clf-c02',
      domainSlug: meta.domainSlug,
      domainTitle: meta.domainTitle,
      topicSlug: meta.topicSlug,
      topicTitle: meta.topicTitle,
      conceptSlug: meta.topicSlug,
      examDomainTag: v.exam_domain_tag ?? meta.domainTitle,
      explanation: v.explanation,
      sourceNote: v.source_note ?? 'Published ConceptsIn5 question bank item.',
      editorialStatus: 'reviewed_ready',
      verificationNote: null,
      isOriginalPractice: true,
      options: opts,
    });
  }

  return result;
}

// =====================================================================
// 3. CREATE SESSION (SUPABASE OR SERVER PREVIEW)
// =====================================================================

export async function createPracticeSession(params: {
  actor: PracticeActor;
  input: CreateSessionInput;
  idempotencyKey?: string | null;
}): Promise<PracticeSessionStateDto> {
  const { actor, input, idempotencyKey } = params;

  if (actor.mode === 'supabase') {
    const admin = createSupabaseAdminClient();
    const run = async () => {
      let selectedVersionIds: string[] = [];
      let topicId: string | null = input.topicId ?? null;
      let domainId: string | null = input.domainId ?? null;

      if (input.selectionType === 'retry_incorrect') {
        if (!input.sourceSessionId) {
          throw new ValidationError('sourceSessionId is required to retry incorrect questions.');
        }
        const { data: srcSession } = await admin
          .from('practice_sessions')
          .select('id, user_id, status')
          .eq('id', input.sourceSessionId)
          .maybeSingle();

        if (!srcSession || srcSession.user_id !== actor.ownerId) {
          throw new NotFoundError('Source practice session not found.');
        }
        if (srcSession.status !== 'submitted') {
          throw new ConflictError('Only submitted sessions can generate an incorrect-question retry.');
        }

        const [{ data: srcQuestions }, { data: srcResponses }] = await Promise.all([
          admin
            .from('practice_session_questions')
            .select('question_version_id, sort_order')
            .eq('session_id', input.sourceSessionId)
            .order('sort_order', { ascending: true }),
          admin
            .from('practice_responses')
            .select('question_version_id, is_correct')
            .eq('session_id', input.sourceSessionId),
        ]);

        const correctSet = new Set(
          (srcResponses ?? []).filter((r) => r.is_correct === true).map((r) => r.question_version_id),
        );
        selectedVersionIds = (srcQuestions ?? [])
          .map((sq) => sq.question_version_id)
          .filter((vId) => !correctSet.has(vId));

        if (selectedVersionIds.length === 0) {
          throw new UnprocessableEntityError(
            'All questions in that session were already answered correctly.',
          );
        }
      } else {
        if (input.domainSlug && !domainId) {
          const { data: d } = await admin
            .from('domains')
            .select('id')
            .eq('slug', input.domainSlug)
            .maybeSingle();
          domainId = d?.id ?? null;
        }
        if (input.topicSlug && !topicId) {
          const { data: t } = await admin
            .from('topics')
            .select('id')
            .eq('slug', input.topicSlug)
            .maybeSingle();
          topicId = t?.id ?? null;
        }

        let query = admin
          .from('safe_published_questions')
          .select('question_id, question_version_id, difficulty, exam_domain_tag');

        if (input.difficulty !== 'all') {
          query = query.eq('difficulty', input.difficulty);
        }

        const { data: safeRows, error: qErr } = await query;
        if (qErr) throw qErr;

        let eligible = safeRows ?? [];
        if (topicId || domainId) {
          let targetTopicIds: string[] = topicId ? [topicId] : [];
          if (!topicId && domainId) {
            const { data: dTopics } = await admin
              .from('topics')
              .select('id')
              .eq('domain_id', domainId);
            targetTopicIds = (dTopics ?? []).map((dt) => dt.id);
          }
          if (targetTopicIds.length === 0) {
            eligible = [];
          } else {
            const { data: mapped } = await admin
              .from('question_topic_map')
              .select('question_id')
              .in('topic_id', targetTopicIds);
            const allowedQIds = new Set((mapped ?? []).map((m) => m.question_id));
            eligible = eligible.filter((r) => allowedQIds.has(r.question_id));
          }
        }

        if (eligible.length === 0) {
          throw new UnprocessableEntityError(
            'No published practice questions match your selected filters yet.',
          );
        }

        const picked = shuffleInPlace([...eligible]).slice(
          0,
          Math.min(input.questionCount, eligible.length),
        );
        selectedVersionIds = picked.map((p) => p.question_version_id);
      }

      const dbSelectionType =
        input.selectionType === 'topic' || input.selectionType === 'domain'
          ? input.selectionType
          : input.selectionType === 'mixed'
            ? 'mixed'
            : 'custom';

      const { data: sessionRow, error: sErr } = await admin
        .from('practice_sessions')
        .insert({
          user_id: actor.ownerId,
          session_type: input.sessionType,
          selection_type: dbSelectionType,
          topic_id: topicId,
          domain_id: domainId,
          status: 'in_progress',
          question_count: selectedVersionIds.length,
        })
        .select('*')
        .single();

      if (sErr) throw sErr;

      const snapshotInserts = selectedVersionIds.map((qvId, index) => ({
        session_id: sessionRow.id,
        question_version_id: qvId,
        sort_order: index,
      }));
      const { error: sqErr } = await admin
        .from('practice_session_questions')
        .insert(snapshotInserts);
      if (sqErr) throw sqErr;

      const recordsMap = await loadSupabaseQuestionRecordsByVersionIds(
        admin,
        selectedVersionIds,
      );
      const questions = selectedVersionIds
        .map((id) => recordsMap.get(id))
        .filter((r): r is ServerQuestionRecord => Boolean(r))
        .map(toSafeQuestionDto);

      const dto: PracticeSessionStateDto = {
        id: sessionRow.id,
        sessionType: input.sessionType,
        selectionType: input.selectionType,
        selectionLabel: buildSelectionLabel(input),
        feedbackMode: input.sessionType === 'mock' ? 'end_of_session' : input.feedbackMode,
        status: 'in_progress',
        questionCount: questions.length,
        startedAt: sessionRow.started_at,
        submittedAt: null,
        questions,
        feedbackByVersionId: {},
        draftSelectionsByVersionId: {},
        markedQuestionVersionIds: [],
      };

      return { status: 201, body: dto };
    };

    const execResult = await executeWithIdempotency({
      adminClient: admin,
      actorUserId: actor.ownerId,
      operation: 'practice.create_session',
      idempotencyKey: idempotencyKey ?? null,
      payload: input,
      execute: run,
    });
    return execResult.body;
  }

  // ---- Server-only Preview Mode (unconfigured Supabase fallback; still zero answer-key leakage) ----
  const reqHash = crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex');
  if (idempotencyKey) {
    const trimmedKey = idempotencyKey.trim();
    const idemLookup = `${actor.ownerId}:create:${trimmedKey}`;
    const existingIdem = previewIdempotency.get(idemLookup);
    if (existingIdem) {
      if (existingIdem.requestHash !== reqHash) {
        throw new ConflictError('Idempotency-Key was already used with a different request payload.');
      }
      return existingIdem.body as PracticeSessionStateDto;
    }
  }

  let selectedRecords: ServerQuestionRecord[] = [];

  if (input.selectionType === 'retry_incorrect') {
    if (!input.sourceSessionId) {
      throw new ValidationError('sourceSessionId is required to retry incorrect questions.');
    }
    const source = previewSessions.get(input.sourceSessionId);
    if (!source || source.ownerId !== actor.ownerId) {
      throw new NotFoundError('Source practice session not found.');
    }
    if (source.status !== 'submitted' || !source.cachedResults) {
      throw new ConflictError('Only submitted sessions can generate an incorrect-question retry.');
    }

    selectedRecords = source.cachedResults.items
      .filter((item) => !item.feedback.isCorrect)
      .map((item) => getServerQuestionVersionById(item.question.questionVersionId))
      .filter((r): r is ServerQuestionRecord => Boolean(r));

    if (selectedRecords.length === 0) {
      throw new UnprocessableEntityError(
        'All questions in that session were already answered correctly.',
      );
    }
  } else {
    const domainSlug =
      input.domainSlug ??
      (input.domainId ? catalogDomains.find((d) => d.id === input.domainId)?.slug : undefined);
    const topicSlug =
      input.topicSlug ??
      (input.topicId ? catalogTopics.find((t) => t.id === input.topicId)?.slug : undefined);

    const eligible = filterServerQuestions({
      pathSlug: input.selectionType === 'path' ? input.pathSlug : undefined,
      domainSlug: input.selectionType === 'domain' ? domainSlug : undefined,
      topicSlug: input.selectionType === 'topic' ? topicSlug : undefined,
      conceptSlug: input.selectionType === 'concept' ? input.conceptSlug : undefined,
      difficulty: input.difficulty,
      questionType: input.questionType,
    });

    if (eligible.length === 0) {
      throw new UnprocessableEntityError(
        'No practice questions match the selected path, topic, or difficulty filters yet.',
      );
    }

    const useWeighted =
      input.selectionType === 'mixed' ||
      (input.selectionType === 'path' &&
        (!input.pathSlug || input.pathSlug === 'aws-cloud-practitioner-clf-c02'));

    selectedRecords = selectBalancedQuestions(eligible, input.questionCount, useWeighted);
  }

  const sessionId = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  const stored: PreviewStoredSession = {
    id: sessionId,
    ownerId: actor.ownerId,
    sessionType: input.sessionType,
    selectionType: input.selectionType,
    selectionLabel: buildSelectionLabel(input),
    feedbackMode: input.sessionType === 'mock' ? 'end_of_session' : input.feedbackMode,
    status: 'in_progress',
    startedAt,
    submittedAt: null,
    durationSeconds: null,
    questionSnapshots: selectedRecords,
    gradedFeedbackByVersionId: new Map(),
    draftSelectionsByVersionId: new Map(),
    markedQuestionVersionIds: new Set(),
    cachedResults: null,
  };
  previewSessions.set(sessionId, stored);

  const dto: PracticeSessionStateDto = {
    id: sessionId,
    sessionType: stored.sessionType,
    selectionType: stored.selectionType,
    selectionLabel: stored.selectionLabel,
    feedbackMode: stored.feedbackMode,
    status: stored.status,
    questionCount: selectedRecords.length,
    startedAt,
    submittedAt: null,
    questions: selectedRecords.map(toSafeQuestionDto),
    feedbackByVersionId: {},
    draftSelectionsByVersionId: {},
    markedQuestionVersionIds: [],
  };

  if (idempotencyKey) {
    previewIdempotency.set(`${actor.ownerId}:create:${idempotencyKey.trim()}`, {
      requestHash: reqHash,
      status: 201,
      body: dto,
    });
  }

  return dto;
}

// =====================================================================
// 4. GET SESSION STATE (SAFE PAYLOAD ONLY)
// =====================================================================

export async function getPracticeSessionState(params: {
  actor: PracticeActor;
  sessionId: string;
}): Promise<PracticeSessionStateDto> {
  const { actor, sessionId } = params;

  if (actor.mode === 'supabase') {
    const admin = createSupabaseAdminClient();
    const { data: sessionRow, error: sErr } = await admin
      .from('practice_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();

    if (sErr) throw sErr;
    if (!sessionRow) {
      throw new NotFoundError('Practice session not found.');
    }
    if (sessionRow.user_id !== actor.ownerId) {
      throw new ForbiddenError('You do not have access to this practice session.');
    }

    const [{ data: sqRows }, { data: respRows }] = await Promise.all([
      admin
        .from('practice_session_questions')
        .select('question_version_id, sort_order, marked_for_review')
        .eq('session_id', sessionId)
        .order('sort_order', { ascending: true }),
      admin
        .from('practice_responses')
        .select('id, question_version_id, is_correct, practice_response_options(option_id)')
        .eq('session_id', sessionId),
    ]);

    const versionIds = (sqRows ?? []).map((r) => r.question_version_id);
    const recordsMap = await loadSupabaseQuestionRecordsByVersionIds(admin, versionIds);
    const records = versionIds
      .map((id) => recordsMap.get(id))
      .filter((r): r is ServerQuestionRecord => Boolean(r));

    const feedbackByVersionId: Record<string, QuestionFeedbackDto> = {};
    const draftSelectionsByVersionId: Record<string, string[]> = {};

    for (const r of respRows ?? []) {
      const selectedIds = (r.practice_response_options ?? []).map((o) => o.option_id);
      draftSelectionsByVersionId[r.question_version_id] = selectedIds;

      const record = recordsMap.get(r.question_version_id);
      // Reveal answer keys only when already graded in practice mode or after session submission
      if (record && (sessionRow.status === 'submitted' || (sessionRow.session_type === 'practice' && r.is_correct !== null))) {
        const graded = gradeQuestionResponse({
          questionType: record.questionType,
          options: record.options,
          selectedOptionIds: selectedIds,
        });
        feedbackByVersionId[r.question_version_id] = toQuestionFeedbackDto(record, graded);
      }
    }

    return {
      id: sessionRow.id,
      sessionType: sessionRow.session_type as 'practice' | 'mock',
      selectionType: sessionRow.selection_type,
      selectionLabel:
        sessionRow.selection_type === 'mixed'
          ? 'Mixed CLF-C02 Practice'
          : 'Practice Assessment Session',
      feedbackMode: sessionRow.session_type === 'mock' ? 'end_of_session' : 'immediate',
      status: sessionRow.status as PracticeSessionStatus,
      questionCount: sessionRow.question_count,
      startedAt: sessionRow.started_at,
      submittedAt: sessionRow.submitted_at,
      questions: records.map(toSafeQuestionDto),
      feedbackByVersionId,
      draftSelectionsByVersionId,
      markedQuestionVersionIds: (sqRows ?? [])
        .filter((sq) => sq.marked_for_review)
        .map((sq) => sq.question_version_id),
    };
  }

  const stored = previewSessions.get(sessionId);
  if (!stored) {
    throw new NotFoundError('Practice session not found.');
  }
  if (stored.ownerId !== actor.ownerId) {
    throw new ForbiddenError('You do not have access to this practice session.');
  }

  return {
    id: stored.id,
    sessionType: stored.sessionType,
    selectionType: stored.selectionType,
    selectionLabel: stored.selectionLabel,
    feedbackMode: stored.feedbackMode,
    status: stored.status,
    questionCount: stored.questionSnapshots.length,
    startedAt: stored.startedAt,
    submittedAt: stored.submittedAt,
    questions: stored.questionSnapshots.map(toSafeQuestionDto),
    feedbackByVersionId: Object.fromEntries(stored.gradedFeedbackByVersionId.entries()),
    draftSelectionsByVersionId: Object.fromEntries(stored.draftSelectionsByVersionId.entries()),
    markedQuestionVersionIds: Array.from(stored.markedQuestionVersionIds),
  };
}

// =====================================================================
// 5. SAVE DRAFT / FLAG FOR REVIEW (WITHOUT REVEALING ANSWER KEYS)
// =====================================================================

export async function saveDraftQuestionSelection(params: {
  actor: PracticeActor;
  sessionId: string;
  input: SaveDraftInput;
}): Promise<{ saved: true }> {
  const { actor, sessionId, input } = params;

  if (actor.mode === 'supabase') {
    const admin = createSupabaseAdminClient();
    const { data: sessionRow } = await admin
      .from('practice_sessions')
      .select('id, user_id, status')
      .eq('id', sessionId)
      .maybeSingle();

    if (!sessionRow) throw new NotFoundError('Practice session not found.');
    if (sessionRow.user_id !== actor.ownerId) {
      throw new ForbiddenError('You do not have access to this practice session.');
    }
    if (sessionRow.status !== 'in_progress') {
      throw new ConflictError('Submitted or closed sessions cannot be modified.');
    }

    const { data: sq } = await admin
      .from('practice_session_questions')
      .select('question_version_id')
      .eq('session_id', sessionId)
      .eq('question_version_id', input.questionVersionId)
      .maybeSingle();
    if (!sq) {
      throw new ValidationError('Question version does not belong to this session.');
    }

    const records = await loadSupabaseQuestionRecordsByVersionIds(admin, [input.questionVersionId]);
    const record = records.get(input.questionVersionId);
    if (!record) throw new NotFoundError('Snapshotted question version not found.');

    // Validate option membership strictly without grading
    gradeQuestionResponse({
      questionType: record.questionType,
      options: record.options,
      selectedOptionIds: input.selectedOptionIds,
    });

    if (input.markedForReview !== undefined) {
      await admin
        .from('practice_session_questions')
        .update({ marked_for_review: input.markedForReview })
        .eq('session_id', sessionId)
        .eq('question_version_id', input.questionVersionId);
    }

    const { data: resp } = await admin
      .from('practice_responses')
      .upsert(
        {
          session_id: sessionId,
          question_version_id: input.questionVersionId,
          is_correct: null,
          answered_at: input.selectedOptionIds.length > 0 ? new Date().toISOString() : null,
        },
        { onConflict: 'session_id,question_version_id' },
      )
      .select('id')
      .single();

    if (resp) {
      await admin.from('practice_response_options').delete().eq('response_id', resp.id);
      if (input.selectedOptionIds.length > 0) {
        await admin.from('practice_response_options').insert(
          Array.from(new Set(input.selectedOptionIds)).map((optId) => ({
            response_id: resp.id,
            option_id: optId,
          })),
        );
      }
    }

    return { saved: true };
  }

  const stored = previewSessions.get(sessionId);
  if (!stored) throw new NotFoundError('Practice session not found.');
  if (stored.ownerId !== actor.ownerId) {
    throw new ForbiddenError('You do not have access to this practice session.');
  }
  if (stored.status !== 'in_progress') {
    throw new ConflictError('Submitted or closed sessions cannot be modified.');
  }

  const record = stored.questionSnapshots.find(
    (q) => q.questionVersionId === input.questionVersionId,
  );
  if (!record) {
    throw new ValidationError('Question version does not belong to this practice session.');
  }

  // Validates option membership & MCQ cardinality even for drafts
  gradeQuestionResponse({
    questionType: record.questionType,
    options: record.options,
    selectedOptionIds: input.selectedOptionIds,
  });

  stored.draftSelectionsByVersionId.set(
    input.questionVersionId,
    Array.from(new Set(input.selectedOptionIds)),
  );
  if (input.markedForReview === true) {
    stored.markedQuestionVersionIds.add(input.questionVersionId);
  } else if (input.markedForReview === false) {
    stored.markedQuestionVersionIds.delete(input.questionVersionId);
  }

  return { saved: true };
}

// =====================================================================
// 6. SUBMIT ONE RESPONSE (IMMEDIATE PRACTICE FEEDBACK)
// =====================================================================

export async function submitPracticeResponse(params: {
  actor: PracticeActor;
  sessionId: string;
  input: SubmitResponseInput;
  idempotencyKey?: string | null;
}): Promise<QuestionFeedbackDto> {
  const { actor, sessionId, input, idempotencyKey } = params;

  if (actor.mode === 'supabase') {
    const admin = createSupabaseAdminClient();
    const run = async () => {
      const { data: sessionRow } = await admin
        .from('practice_sessions')
        .select('id, user_id, session_type, status')
        .eq('id', sessionId)
        .maybeSingle();

      if (!sessionRow) throw new NotFoundError('Practice session not found.');
      if (sessionRow.user_id !== actor.ownerId) {
        throw new ForbiddenError('You do not have access to this practice session.');
      }
      if (sessionRow.status !== 'in_progress') {
        throw new ConflictError('Cannot submit responses to a finalized session.');
      }
      if (sessionRow.session_type === 'mock') {
        throw new ConflictError('Immediate answer reveal is disabled in mock exam mode.');
      }

      const { data: sq } = await admin
        .from('practice_session_questions')
        .select('question_version_id')
        .eq('session_id', sessionId)
        .eq('question_version_id', input.questionVersionId)
        .maybeSingle();
      if (!sq) {
        throw new ValidationError('Question version does not belong to this session.');
      }

      const recordsMap = await loadSupabaseQuestionRecordsByVersionIds(admin, [
        input.questionVersionId,
      ]);
      const record = recordsMap.get(input.questionVersionId);
      if (!record) {
        throw new NotFoundError('Snapshotted question version could not be loaded.');
      }

      const graded = gradeQuestionResponse({
        questionType: record.questionType,
        options: record.options,
        selectedOptionIds: input.selectedOptionIds,
      });

      const { data: respRow, error: respErr } = await admin
        .from('practice_responses')
        .upsert(
          {
            session_id: sessionId,
            question_version_id: input.questionVersionId,
            is_correct: graded.isCorrect,
            answered_at: new Date().toISOString(),
            time_spent_seconds: input.timeSpentSeconds ?? null,
          },
          { onConflict: 'session_id,question_version_id' },
        )
        .select('id')
        .single();

      if (respErr) throw respErr;

      await admin.from('practice_response_options').delete().eq('response_id', respRow.id);
      if (graded.selectedOptionIds.length > 0) {
        const { error: optErr } = await admin.from('practice_response_options').insert(
          graded.selectedOptionIds.map((optId) => ({
            response_id: respRow.id,
            option_id: optId,
          })),
        );
        if (optErr) throw optErr;
      }

      return { status: 200, body: toQuestionFeedbackDto(record, graded) };
    };

    const exec = await executeWithIdempotency({
      adminClient: admin,
      actorUserId: actor.ownerId,
      operation: `practice.submit_response.${sessionId}`,
      idempotencyKey: idempotencyKey ?? null,
      payload: input,
      execute: run,
    });
    return exec.body;
  }

  // ---- Server-only Preview Mode ----
  const reqHash = crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex');
  if (idempotencyKey) {
    const existing = previewIdempotency.get(
      `${actor.ownerId}:resp:${sessionId}:${idempotencyKey.trim()}`,
    );
    if (existing) {
      if (existing.requestHash !== reqHash) {
        throw new ConflictError('Idempotency-Key was already used with a different request payload.');
      }
      return existing.body as QuestionFeedbackDto;
    }
  }

  const stored = previewSessions.get(sessionId);
  if (!stored) throw new NotFoundError('Practice session not found.');
  if (stored.ownerId !== actor.ownerId) {
    throw new ForbiddenError('You do not have access to this practice session.');
  }
  if (stored.status !== 'in_progress') {
    throw new ConflictError('Cannot submit responses to a finalized session.');
  }
  if (stored.sessionType === 'mock' || stored.feedbackMode === 'end_of_session') {
    throw new ConflictError(
      'Immediate feedback is disabled when end-of-session review mode is selected.',
    );
  }

  const record = stored.questionSnapshots.find(
    (q) => q.questionVersionId === input.questionVersionId,
  );
  if (!record) {
    throw new ValidationError('Question version does not belong to this practice session.');
  }

  const graded = gradeQuestionResponse({
    questionType: record.questionType,
    options: record.options,
    selectedOptionIds: input.selectedOptionIds,
  });

  const feedback = toQuestionFeedbackDto(record, graded);
  stored.draftSelectionsByVersionId.set(input.questionVersionId, graded.selectedOptionIds);
  stored.gradedFeedbackByVersionId.set(input.questionVersionId, feedback);

  if (idempotencyKey) {
    previewIdempotency.set(`${actor.ownerId}:resp:${sessionId}:${idempotencyKey.trim()}`, {
      requestHash: reqHash,
      status: 200,
      body: feedback,
    });
  }

  return feedback;
}

// =====================================================================
// 7. FINALIZE & GRADE SESSION ATOMICALLY ON SERVER
// =====================================================================

export async function finalizePracticeSession(params: {
  actor: PracticeActor;
  sessionId: string;
  input: FinalizeSessionInput;
  idempotencyKey?: string | null;
}): Promise<PracticeResultsDto> {
  const { actor, sessionId, input, idempotencyKey } = params;

  if (actor.mode === 'supabase') {
    const admin = createSupabaseAdminClient();
    const run = async () => {
      const { data: sessionRow } = await admin
        .from('practice_sessions')
        .select('*')
        .eq('id', sessionId)
        .maybeSingle();

      if (!sessionRow) throw new NotFoundError('Practice session not found.');
      if (sessionRow.user_id !== actor.ownerId) {
        throw new ForbiddenError('You do not have access to this practice session.');
      }
      if (sessionRow.status !== 'in_progress') {
        throw new ConflictError('Practice session has already reached a terminal state.');
      }

      const { data: sqRows } = await admin
        .from('practice_session_questions')
        .select('question_version_id, sort_order')
        .eq('session_id', sessionId)
        .order('sort_order', { ascending: true });

      const versionIds = (sqRows ?? []).map((sq) => sq.question_version_id);
      const recordsMap = await loadSupabaseQuestionRecordsByVersionIds(admin, versionIds);
      const records = versionIds
        .map((id) => recordsMap.get(id))
        .filter((r): r is ServerQuestionRecord => Boolean(r));

      const { data: existingResponses } = await admin
        .from('practice_responses')
        .select('id, question_version_id, practice_response_options(option_id)')
        .eq('session_id', sessionId);

      const selectionsByVersionId = new Map<string, string[]>();
      for (const er of existingResponses ?? []) {
        selectionsByVersionId.set(
          er.question_version_id,
          (er.practice_response_options ?? []).map((o) => o.option_id),
        );
      }

      // Apply optional batch answers submitted alongside finalize while status is still in_progress
      if (input.answers && input.answers.length > 0) {
        const versionSet = new Set(versionIds);
        for (const ans of input.answers) {
          if (!versionSet.has(ans.questionVersionId)) {
            throw new ValidationError('Answer references a question version outside this session.');
          }
          selectionsByVersionId.set(
            ans.questionVersionId,
            Array.from(new Set(ans.selectedOptionIds)),
          );
        }
      }

      const submittedAt = new Date().toISOString();
      const results = calculateSessionResults({
        sessionId,
        selectionType: sessionRow.selection_type,
        selectionLabel:
          sessionRow.selection_type === 'mixed'
            ? 'Mixed CLF-C02 Practice'
            : 'Practice Assessment Session',
        startedAt: sessionRow.started_at,
        submittedAt,
        questions: records,
        selectionsByVersionId,
      });

      // Persist graded responses BEFORE setting session status='submitted' (trg_practice_responses_mutable)
      for (const item of results.items) {
        const { data: savedResp, error: srErr } = await admin
          .from('practice_responses')
          .upsert(
            {
              session_id: sessionId,
              question_version_id: item.question.questionVersionId,
              is_correct: item.feedback.isCorrect,
              answered_at: item.feedback.isAnswered ? submittedAt : null,
            },
            { onConflict: 'session_id,question_version_id' },
          )
          .select('id')
          .single();
        if (srErr) throw srErr;

        await admin.from('practice_response_options').delete().eq('response_id', savedResp.id);
        if (item.feedback.selectedOptionIds.length > 0) {
          const { error: roErr } = await admin.from('practice_response_options').insert(
            item.feedback.selectedOptionIds.map((optId) => ({
              response_id: savedResp.id,
              option_id: optId,
            })),
          );
          if (roErr) throw roErr;
        }
      }

      const { error: updErr } = await admin
        .from('practice_sessions')
        .update({
          status: 'submitted',
          submitted_at: submittedAt,
          score_raw: results.correctCount,
          score_percent: results.scorePercent,
          duration_seconds: input.durationSeconds ?? null,
        })
        .eq('id', sessionId)
        .eq('status', 'in_progress');
      if (updErr) throw updErr;

      return { status: 200, body: results };
    };

    const exec = await executeWithIdempotency({
      adminClient: admin,
      actorUserId: actor.ownerId,
      operation: `practice.submit_session.${sessionId}`,
      idempotencyKey: idempotencyKey ?? null,
      payload: input,
      execute: run,
    });
    return exec.body;
  }

  // ---- Server-only Preview Mode ----
  const reqHash = crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex');
  if (idempotencyKey) {
    const existing = previewIdempotency.get(
      `${actor.ownerId}:submit:${sessionId}:${idempotencyKey.trim()}`,
    );
    if (existing) {
      if (existing.requestHash !== reqHash) {
        throw new ConflictError('Idempotency-Key was already used with a different request payload.');
      }
      return existing.body as PracticeResultsDto;
    }
  }

  const stored = previewSessions.get(sessionId);
  if (!stored) throw new NotFoundError('Practice session not found.');
  if (stored.ownerId !== actor.ownerId) {
    throw new ForbiddenError('You do not have access to this practice session.');
  }
  if (stored.status !== 'in_progress') {
    throw new ConflictError('Practice session has already been submitted.');
  }

  if (input.answers && input.answers.length > 0) {
    const snapshotIds = new Set(stored.questionSnapshots.map((q) => q.questionVersionId));
    for (const ans of input.answers) {
      if (!snapshotIds.has(ans.questionVersionId)) {
        throw new ValidationError('Answer references a question version outside this session.');
      }
      stored.draftSelectionsByVersionId.set(
        ans.questionVersionId,
        Array.from(new Set(ans.selectedOptionIds)),
      );
    }
  }

  const submittedAt = new Date().toISOString();
  const results = calculateSessionResults({
    sessionId: stored.id,
    selectionType: stored.selectionType,
    selectionLabel: stored.selectionLabel,
    startedAt: stored.startedAt,
    submittedAt,
    questions: stored.questionSnapshots,
    selectionsByVersionId: stored.draftSelectionsByVersionId,
  });

  for (const item of results.items) {
    stored.gradedFeedbackByVersionId.set(item.question.questionVersionId, item.feedback);
  }

  stored.status = 'submitted';
  stored.submittedAt = submittedAt;
  stored.durationSeconds = input.durationSeconds ?? null;
  stored.cachedResults = results;

  if (idempotencyKey) {
    previewIdempotency.set(`${actor.ownerId}:submit:${sessionId}:${idempotencyKey.trim()}`, {
      requestHash: reqHash,
      status: 200,
      body: results,
    });
  }

  return results;
}

// =====================================================================
// 8. GET SUBMITTED RESULTS (BLOCKED WHILE IN_PROGRESS)
// =====================================================================

export async function getPracticeSessionResults(params: {
  actor: PracticeActor;
  sessionId: string;
}): Promise<PracticeResultsDto> {
  const { actor, sessionId } = params;

  if (actor.mode === 'supabase') {
    const admin = createSupabaseAdminClient();
    const { data: sessionRow } = await admin
      .from('practice_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();

    if (!sessionRow) throw new NotFoundError('Practice session not found.');
    if (sessionRow.user_id !== actor.ownerId) {
      throw new ForbiddenError('You do not have access to this practice session.');
    }
    if (sessionRow.status !== 'submitted') {
      throw new ConflictError('Results are only available after the session is submitted.');
    }

    const [{ data: sqRows }, { data: respRows }] = await Promise.all([
      admin
        .from('practice_session_questions')
        .select('question_version_id, sort_order')
        .eq('session_id', sessionId)
        .order('sort_order', { ascending: true }),
      admin
        .from('practice_responses')
        .select('question_version_id, practice_response_options(option_id)')
        .eq('session_id', sessionId),
    ]);

    const versionIds = (sqRows ?? []).map((sq) => sq.question_version_id);
    const recordsMap = await loadSupabaseQuestionRecordsByVersionIds(admin, versionIds);
    const records = versionIds
      .map((id) => recordsMap.get(id))
      .filter((r): r is ServerQuestionRecord => Boolean(r));

    const selectionsByVersionId = new Map<string, string[]>();
    for (const r of respRows ?? []) {
      selectionsByVersionId.set(
        r.question_version_id,
        (r.practice_response_options ?? []).map((o) => o.option_id),
      );
    }

    return calculateSessionResults({
      sessionId: sessionRow.id,
      selectionType: sessionRow.selection_type,
      selectionLabel:
        sessionRow.selection_type === 'mixed'
          ? 'Mixed CLF-C02 Practice'
          : 'Practice Assessment Session',
      startedAt: sessionRow.started_at,
      submittedAt: sessionRow.submitted_at ?? sessionRow.updated_at,
      questions: records,
      selectionsByVersionId,
    });
  }

  const stored = previewSessions.get(sessionId);
  if (!stored) throw new NotFoundError('Practice session not found.');
  if (stored.ownerId !== actor.ownerId) {
    throw new ForbiddenError('You do not have access to this practice session.');
  }
  if (stored.status !== 'submitted' || !stored.cachedResults) {
    throw new ConflictError('Results are only available after the session is submitted.');
  }

  return stored.cachedResults;
}

// =====================================================================
// 9. LEARNER PRACTICE ANALYTICS FOR DASHBOARD & ARENA
// =====================================================================

const MIN_ACCURACY_SAMPLE = 5;

export async function getLearnerPracticeAnalytics(
  actor: PracticeActor,
): Promise<PracticeAnalyticsDto> {
  if (actor.mode === 'supabase') {
    const supabase = await createSupabaseServerClient();
    const admin = createSupabaseAdminClient();
    if (!supabase) {
      throw new UnprocessableEntityError('Supabase environment is not configured.');
    }

    const { data: sessions } = await supabase
      .from('practice_sessions')
      .select('id, selection_type, question_count, score_raw, score_percent, submitted_at')
      .eq('user_id', actor.ownerId)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false })
      .limit(20);

    const submittedList = sessions ?? [];
    if (submittedList.length === 0) {
      return {
        hasMinimumSample: false,
        minimumSampleRequired: MIN_ACCURACY_SAMPLE,
        questionsAttemptedCount: 0,
        correctCount: 0,
        incorrectCount: 0,
        unansweredCount: 0,
        overallAccuracyPercent: null,
        submittedSessionsCount: 0,
        recentSessions: [],
        weakTopics: [],
        recommendedRevisionConcepts: [],
        incorrectQuestionsToRetry: [],
      };
    }

    const sessionIds = submittedList.map((s) => s.id);
    const { data: responses } = await admin
      .from('practice_responses')
      .select('session_id, question_version_id, is_correct, answered_at')
      .in('session_id', sessionIds);

    const vIds = Array.from(new Set((responses ?? []).map((r) => r.question_version_id)));
    const recordMap = await loadSupabaseQuestionRecordsByVersionIds(admin, vIds);

    return buildAnalyticsFromSubmissions({
      sessions: submittedList.map((s) => ({
        sessionId: s.id,
        selectionLabel:
          s.selection_type === 'mixed'
            ? 'Mixed CLF-C02 Practice'
            : 'Practice Assessment Session',
        questionCount: s.question_count,
        submittedAt: s.submitted_at ?? new Date().toISOString(),
      })),
      responses: (responses ?? []).map((r) => ({
        sessionId: r.session_id,
        questionVersionId: r.question_version_id,
        isAnswered: r.answered_at !== null,
        isCorrect: r.is_correct === true,
      })),
      lookupRecord: (vId) => recordMap.get(vId),
    });
  }

  // Server preview sessions for this actor
  const submitted = Array.from(previewSessions.values())
    .filter((s) => s.ownerId === actor.ownerId && s.status === 'submitted' && s.cachedResults)
    .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''));

  const flatResponses: {
    sessionId: string;
    questionVersionId: string;
    isAnswered: boolean;
    isCorrect: boolean;
  }[] = [];

  for (const s of submitted) {
    for (const item of s.cachedResults!.items) {
      flatResponses.push({
        sessionId: s.id,
        questionVersionId: item.question.questionVersionId,
        isAnswered: item.feedback.isAnswered,
        isCorrect: item.feedback.isCorrect,
      });
    }
  }

  return buildAnalyticsFromSubmissions({
    sessions: submitted.map((s) => ({
      sessionId: s.id,
      selectionLabel: s.selectionLabel,
      questionCount: s.questionSnapshots.length,
      submittedAt: s.submittedAt ?? s.startedAt,
    })),
    responses: flatResponses,
    lookupRecord: (vId) => getServerQuestionVersionById(vId),
  });
}

function buildAnalyticsFromSubmissions(params: {
  sessions: {
    sessionId: string;
    selectionLabel: string;
    questionCount: number;
    submittedAt: string;
  }[];
  responses: {
    sessionId: string;
    questionVersionId: string;
    isAnswered: boolean;
    isCorrect: boolean;
  }[];
  lookupRecord: (vId: string) => ServerQuestionRecord | undefined;
}): PracticeAnalyticsDto {
  let questionsAttemptedCount = 0;
  let correctCount = 0;
  let unansweredCount = 0;

  const sessionStats = new Map<string, { correct: number; incorrect: number }>();
  const topicStats = new Map<
    string,
    {
      topicSlug: string;
      topicTitle: string;
      conceptSlug: string;
      attemptedCount: number;
      correctCount: number;
    }
  >();
  const incorrectList: PracticeAnalyticsDto['incorrectQuestionsToRetry'] = [];
  const seenIncorrectQIds = new Set<string>();

  for (const resp of params.responses) {
    const sEntry = sessionStats.get(resp.sessionId) ?? { correct: 0, incorrect: 0 };
    if (resp.isAnswered) {
      questionsAttemptedCount += 1;
      if (resp.isCorrect) {
        correctCount += 1;
        sEntry.correct += 1;
      } else {
        sEntry.incorrect += 1;
      }
    } else {
      unansweredCount += 1;
    }
    sessionStats.set(resp.sessionId, sEntry);

    const record = params.lookupRecord(resp.questionVersionId);
    if (!record) continue;

    if (resp.isAnswered) {
      const tEntry = topicStats.get(record.topicSlug) ?? {
        topicSlug: record.topicSlug,
        topicTitle: record.topicTitle,
        conceptSlug: record.conceptSlug,
        attemptedCount: 0,
        correctCount: 0,
      };
      tEntry.attemptedCount += 1;
      if (resp.isCorrect) tEntry.correctCount += 1;
      topicStats.set(record.topicSlug, tEntry);
    }

    if (!resp.isCorrect && !seenIncorrectQIds.has(record.questionId)) {
      seenIncorrectQIds.add(record.questionId);
      incorrectList.push({
        questionId: record.questionId,
        questionVersionId: record.questionVersionId,
        sessionId: resp.sessionId,
        stem: record.stem,
        domainTitle: record.domainTitle,
        topicTitle: record.topicTitle,
        conceptSlug: record.conceptSlug,
      });
    }
  }

  const incorrectCount = questionsAttemptedCount - correctCount;
  const hasMinimumSample = questionsAttemptedCount >= MIN_ACCURACY_SAMPLE;
  const overallAccuracyPercent = hasMinimumSample
    ? Number(((correctCount / questionsAttemptedCount) * 100).toFixed(1))
    : null;

  const recentSessions = params.sessions.slice(0, 5).map((s) => {
    const st = sessionStats.get(s.sessionId) ?? { correct: 0, incorrect: 0 };
    return {
      sessionId: s.sessionId,
      selectionLabel: s.selectionLabel,
      questionCount: s.questionCount,
      correctCount: st.correct,
      incorrectCount: st.incorrect,
      scorePercent:
        s.questionCount > 0 ? Number(((st.correct / s.questionCount) * 100).toFixed(1)) : 0,
      submittedAt: s.submittedAt,
    };
  });

  const weakTopics = Array.from(topicStats.values())
    .filter((t) => t.attemptedCount >= 2 && t.correctCount / t.attemptedCount < 0.75)
    .map((t) => ({
      ...t,
      accuracyPercent: Number(((t.correctCount / t.attemptedCount) * 100).toFixed(1)),
    }))
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  const recommendedRevisionConcepts = weakTopics.slice(0, 3).map((wt) => {
    const concept = allCatalogConcepts.find((c) => c.slug === wt.conceptSlug);
    return {
      conceptSlug: wt.conceptSlug,
      conceptTitle: concept?.title ?? wt.topicTitle,
      reason: `${wt.accuracyPercent}% accuracy across ${wt.attemptedCount} answered questions in ${wt.topicTitle}.`,
    };
  });

  return {
    hasMinimumSample,
    minimumSampleRequired: MIN_ACCURACY_SAMPLE,
    questionsAttemptedCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    overallAccuracyPercent,
    submittedSessionsCount: params.sessions.length,
    recentSessions,
    weakTopics,
    recommendedRevisionConcepts,
    incorrectQuestionsToRetry: incorrectList.slice(0, 6),
  };
}

/**
 * Helper used by bookmarks enrichment so saved question bookmarks show safe stems without answer keys.
 */
export function getSafeQuestionSummaryForBookmark(questionId: string) {
  const q = getCurrentServerQuestionByQuestionId(questionId);
  if (!q) return null;
  return {
    questionId: q.questionId,
    stem: q.stem,
    questionType: q.questionType,
    difficulty: q.difficulty,
    domainTitle: q.domainTitle,
    topicTitle: q.topicTitle,
  };
}

export { PRACTICE_SCORE_DISCLAIMER };
