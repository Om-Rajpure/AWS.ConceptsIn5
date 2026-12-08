import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NotFoundError, UnprocessableEntityError } from '@/lib/api/errors';
import type { upsertConceptProgressSchema } from '@/lib/validation/learner.schemas';
import type { z } from 'zod';

type UpsertConceptProgressInput = z.infer<typeof upsertConceptProgressSchema>;

export async function listLearnerProgress(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  const { data: conceptProgress, error: cpErr } = await supabase
    .from('concept_progress')
    .select('id, concept_id, last_seen_version_id, status, last_section_id, started_at, completed_at, last_viewed_at, updated_at, concepts(slug, title, category)')
    .eq('user_id', userId)
    .order('last_viewed_at', { ascending: false });

  if (cpErr) throw cpErr;

  const { data: topicProgress, error: tpErr } = await supabase
    .from('topic_progress')
    .select('id, topic_id, status, completed_at, updated_at')
    .eq('user_id', userId);

  if (tpErr) throw tpErr;

  return {
    concepts: conceptProgress ?? [],
    topics: topicProgress ?? [],
  };
}

export async function upsertConceptProgress(
  userId: string,
  conceptId: string,
  input: UpsertConceptProgressInput,
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  const { data: concept, error: cErr } = await supabase
    .from('concepts')
    .select('id, status, current_version_id')
    .eq('id', conceptId)
    .eq('status', 'published')
    .maybeSingle();

  if (cErr) throw cErr;
  if (!concept) {
    throw new NotFoundError('Published concept not found.');
  }

  if (input.lastSectionId) {
    if (!concept.current_version_id) {
      throw new UnprocessableEntityError('Concept has no active published version.');
    }
    const { data: sec, error: secErr } = await supabase
      .from('content_sections')
      .select('id')
      .eq('id', input.lastSectionId)
      .eq('concept_version_id', concept.current_version_id)
      .maybeSingle();

    if (secErr) throw secErr;
    if (!sec) {
      throw new UnprocessableEntityError('lastSectionId does not belong to the published concept version.');
    }
  }

  const { data: existing, error: exErr } = await supabase
    .from('concept_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('concept_id', conceptId)
    .maybeSingle();

  if (exErr) throw exErr;

  const nowIso = new Date().toISOString();

  // Do not accidentally regress completed status unless explicitly toggling incomplete
  let nextStatus = input.status;
  if (
    existing?.status === 'completed' &&
    input.status === 'in_progress' &&
    !input.allowUncomplete
  ) {
    nextStatus = 'completed';
  }

  const completedAt =
    nextStatus === 'completed'
      ? existing?.completed_at ?? nowIso
      : null;

  const startedAt =
    existing?.started_at ?? (nextStatus !== 'not_started' ? nowIso : null);

  const payload = {
    user_id: userId,
    concept_id: conceptId,
    last_seen_version_id: concept.current_version_id,
    status: nextStatus,
    last_section_id: input.lastSectionId ?? existing?.last_section_id ?? null,
    started_at: startedAt,
    completed_at: completedAt,
    last_viewed_at: nowIso,
  };

  const { data: saved, error: saveErr } = await supabase
    .from('concept_progress')
    .upsert(payload, { onConflict: 'user_id,concept_id' })
    .select('*')
    .single();

  if (saveErr) throw saveErr;

  return saved;
}

export async function getLearnerDashboardSummary(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  const [{ data: progressRows }, { count: bookmarkCount }, { data: sessionRows }, { data: publishedConcepts }] =
    await Promise.all([
      supabase
        .from('concept_progress')
        .select('concept_id, status, last_section_id, last_viewed_at, completed_at, concepts(id, slug, title, category)')
        .eq('user_id', userId)
        .order('last_viewed_at', { ascending: false }),
      supabase
        .from('bookmarks')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId),
      supabase
        .from('practice_sessions')
        .select('id, status, score_raw, question_count, score_percent, submitted_at')
        .eq('user_id', userId)
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: false })
        .limit(20),
      supabase
        .from('concepts')
        .select('id, slug, title, category, short_description')
        .eq('status', 'published')
        .not('current_version_id', 'is', null)
        .order('created_at', { ascending: true }),
    ]);

  const progressList = progressRows ?? [];
  const completedIds = new Set(
    progressList.filter((p) => p.status === 'completed').map((p) => p.concept_id),
  );

  const unfinished = progressList.find((p) => p.status === 'in_progress') ?? null;
  const recentItem = unfinished ?? progressList[0] ?? null;

  const nextConcept =
    (publishedConcepts ?? []).find((c) => !completedIds.has(c.id)) ?? null;

  const submittedSessions = sessionRows ?? [];
  const totalQuestionsAttempted = submittedSessions.reduce(
    (acc, s) => acc + (s.question_count ?? 0),
    0,
  );
  const totalCorrect = submittedSessions.reduce(
    (acc, s) => acc + (s.score_raw ?? 0),
    0,
  );

  const accuracyPercent =
    totalQuestionsAttempted >= 5
      ? Number(((totalCorrect / totalQuestionsAttempted) * 100).toFixed(1))
      : null;

  return {
    resumeItem: recentItem,
    nextRecommendedConcept: nextConcept,
    summary: {
      completedConceptsCount: completedIds.size,
      totalPublishedConceptsCount: (publishedConcepts ?? []).length,
      bookmarksCount: bookmarkCount ?? 0,
      submittedSessionsCount: submittedSessions.length,
      questionsAttemptedCount: totalQuestionsAttempted,
      accuracyPercent,
    },
  };
}
