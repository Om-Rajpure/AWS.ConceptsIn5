import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { recordAuditEvent } from '@/lib/audit/audit.service';
import { executeWithIdempotency } from '@/lib/api/idempotency';
import {
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
} from '@/lib/api/errors';
import {
  validateQuestionPublishInvariants,
  type createQuestionSchema,
  type updateQuestionVersionSchema,
} from '@/lib/validation/question.schemas';
import type { z } from 'zod';

type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
type UpdateQuestionVersionInput = z.infer<typeof updateQuestionVersionSchema>;

export async function createQuestionWithDraft(actorId: string, input: CreateQuestionInput) {
  const admin = createSupabaseAdminClient();

  const optionIssues = validateQuestionPublishInvariants({
    questionType: input.questionType,
    explanation: input.explanation,
    options: input.options.map((o) => ({ is_correct: o.isCorrect })),
  });

  if (optionIssues.length > 0) {
    throw new UnprocessableEntityError(optionIssues.join(' '));
  }

  const { data: question, error: qError } = await admin
    .from('questions')
    .insert({
      question_code: input.questionCode ?? null,
      question_type: input.questionType,
      status: 'draft',
      created_by: actorId,
    })
    .select('*')
    .single();

  if (qError) {
    if (qError.code === '23505') {
      throw new ConflictError('A question with that questionCode already exists.');
    }
    throw qError;
  }

  const { data: version, error: vError } = await admin
    .from('question_versions')
    .insert({
      question_id: question.id,
      version_number: 1,
      stem: input.stem,
      scenario_context: input.scenarioContext ?? null,
      difficulty: input.difficulty,
      explanation: input.explanation,
      exam_domain_tag: input.examDomainTag ?? null,
      source_note: input.sourceNote ?? null,
      is_original_practice: true,
      status: 'draft',
      created_by: actorId,
    })
    .select('*')
    .single();

  if (vError) {
    await admin.from('questions').delete().eq('id', question.id);
    throw vError;
  }

  const { data: options, error: optError } = await admin
    .from('question_options')
    .insert(
      input.options.map((o) => ({
        question_version_id: version.id,
        option_key: o.optionKey,
        option_text: o.optionText,
        is_correct: o.isCorrect,
        option_explanation: o.optionExplanation ?? null,
        sort_order: o.sortOrder,
      })),
    )
    .select('*');

  if (optError) {
    await admin.from('questions').delete().eq('id', question.id);
    throw optError;
  }

  const { error: mapError } = await admin.from('question_topic_map').insert(
    input.topicIds.map((topicId, idx) => ({
      question_id: question.id,
      topic_id: topicId,
      is_primary: idx === 0,
    })),
  );

  if (mapError) {
    await admin.from('questions').delete().eq('id', question.id);
    throw mapError;
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'question.created',
    entityType: 'question',
    entityId: question.id,
    metadata: { versionId: version.id, questionType: input.questionType },
  });

  return { question, version, options: options ?? [] };
}

export async function updateQuestionVersionDraft(
  actorId: string,
  versionId: string,
  input: UpdateQuestionVersionInput,
) {
  const admin = createSupabaseAdminClient();

  const { data: existing, error: fetchError } = await admin
    .from('question_versions')
    .select('*, questions!inner(question_type)')
    .eq('id', versionId)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existing) throw new NotFoundError('Question version not found.');

  if (
    existing.status === 'published' ||
    existing.status === 'superseded' ||
    existing.status === 'rejected'
  ) {
    throw new ConflictError(
      `Cannot modify immutable question version in status "${existing.status}".`,
    );
  }

  const patch: Record<string, unknown> = {};
  if (input.stem !== undefined) patch.stem = input.stem;
  if (input.scenarioContext !== undefined) patch.scenario_context = input.scenarioContext;
  if (input.difficulty !== undefined) patch.difficulty = input.difficulty;
  if (input.explanation !== undefined) patch.explanation = input.explanation;
  if (input.examDomainTag !== undefined) patch.exam_domain_tag = input.examDomainTag;
  if (input.sourceNote !== undefined) patch.source_note = input.sourceNote;
  if (input.status !== undefined) patch.status = input.status;

  if (input.options) {
    if (existing.status !== 'draft' && existing.status !== 'changes_requested') {
      throw new ConflictError(
        `Options can only be replaced while status is draft or changes_requested.`,
      );
    }

    const qType = (existing.questions as { question_type: 'mcq_single' | 'msq_multiple' })
      .question_type;
    const issues = validateQuestionPublishInvariants({
      questionType: qType,
      explanation: input.explanation ?? existing.explanation,
      options: input.options.map((o) => ({ is_correct: o.isCorrect })),
    });
    if (issues.length > 0) {
      throw new UnprocessableEntityError(issues.join(' '));
    }

    const { error: delOptErr } = await admin
      .from('question_options')
      .delete()
      .eq('question_version_id', versionId);
    if (delOptErr) throw delOptErr;

    const { error: insOptErr } = await admin.from('question_options').insert(
      input.options.map((o) => ({
        question_version_id: versionId,
        option_key: o.optionKey,
        option_text: o.optionText,
        is_correct: o.isCorrect,
        option_explanation: o.optionExplanation ?? null,
        sort_order: o.sortOrder,
      })),
    );
    if (insOptErr) throw insOptErr;
  }

  let updated = existing;
  if (Object.keys(patch).length > 0) {
    const { data, error: updErr } = await admin
      .from('question_versions')
      .update(patch)
      .eq('id', versionId)
      .select('*')
      .single();
    if (updErr) throw updErr;
    updated = data;
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'question_version.updated',
    entityType: 'question_version',
    entityId: versionId,
    metadata: { updatedFields: Object.keys(patch), replacedOptions: Boolean(input.options) },
  });

  return updated;
}

export async function publishQuestionVersion(
  actorId: string,
  versionId: string,
  idempotencyKey: string | null,
) {
  const admin = createSupabaseAdminClient();

  return executeWithIdempotency({
    adminClient: admin,
    actorUserId: actorId,
    operation: `publish_question_version:${versionId}`,
    idempotencyKey,
    payload: { versionId },
    execute: async () => {
      const { data, error } = await admin.rpc('publish_question_version', {
        p_version_id: versionId,
        p_actor_id: actorId,
      });

      if (error) {
        throw new Error(error.message);
      }

      return { status: 200, body: data };
    },
  });
}
