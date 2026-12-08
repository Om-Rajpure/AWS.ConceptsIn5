import { createSupabaseServerClient } from '@/lib/supabase/server';
import { clampPageSize, decodeCursor, encodeCursor } from '@/lib/api/pagination';
import { ConflictError, NotFoundError, UnprocessableEntityError } from '@/lib/api/errors';
import type { createBookmarkSchema } from '@/lib/validation/learner.schemas';
import type { z } from 'zod';

type CreateBookmarkInput = z.infer<typeof createBookmarkSchema>;

export async function listLearnerBookmarks(
  userId: string,
  params: { cursor?: string; limit?: number },
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  const limit = clampPageSize(params.limit, 20, 100);
  const cursor = decodeCursor(params.cursor);

  let req = supabase
    .from('bookmarks')
    .select('id, target_type, concept_id, question_id, note, created_at, concepts(id, slug, title, category)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit + 1);

  if (cursor) {
    req = req.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await req;
  if (error) throw error;

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const rawItems = hasMore ? rows.slice(0, limit) : rows;
  const last = rawItems[rawItems.length - 1];

  const questionIds = Array.from(
    new Set(
      rawItems
        .filter((r) => r.target_type === 'question' && typeof r.question_id === 'string')
        .map((r) => r.question_id as string),
    ),
  );

  const safeQuestionById = new Map<
    string,
    {
      question_id: string;
      stem: string;
      question_type: string;
      difficulty: string;
      exam_domain_tag: string | null;
    }
  >();

  if (questionIds.length > 0) {
    const { data: safeQs } = await supabase
      .from('safe_published_questions')
      .select('question_id, stem, question_type, difficulty, exam_domain_tag')
      .in('question_id', questionIds);
    for (const sq of safeQs ?? []) {
      safeQuestionById.set(sq.question_id, sq);
    }
  }

  const items = rawItems.map((item) => ({
    ...item,
    safe_question: item.question_id ? (safeQuestionById.get(item.question_id) ?? null) : null,
  }));

  return {
    items,
    pagination: {
      nextCursor: hasMore && last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
      hasMore,
    },
  };
}

export async function createLearnerBookmark(userId: string, input: CreateBookmarkInput) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  if (input.targetType === 'concept' && input.conceptId) {
    const { data: concept, error: cErr } = await supabase
      .from('concepts')
      .select('id')
      .eq('id', input.conceptId)
      .eq('status', 'published')
      .maybeSingle();

    if (cErr) throw cErr;
    if (!concept) {
      throw new NotFoundError('Published concept not found.');
    }
  } else if (input.targetType === 'question' && input.questionId) {
    const { data: q, error: qErr } = await supabase
      .from('safe_published_questions')
      .select('question_id')
      .eq('question_id', input.questionId)
      .maybeSingle();

    if (qErr) throw qErr;
    if (!q) {
      throw new NotFoundError('Published question not found.');
    }
  }

  const { data: created, error } = await supabase
    .from('bookmarks')
    .insert({
      user_id: userId,
      target_type: input.targetType,
      concept_id: input.conceptId ?? null,
      question_id: input.questionId ?? null,
      note: input.note ?? null,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new ConflictError('Item is already bookmarked.');
    }
    throw error;
  }

  return created;
}

export async function deleteLearnerBookmark(userId: string, bookmarkId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  const { data: deleted, error } = await supabase
    .from('bookmarks')
    .delete()
    .eq('id', bookmarkId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!deleted) {
    throw new NotFoundError('Bookmark not found.');
  }

  return { deletedId: deleted.id };
}
