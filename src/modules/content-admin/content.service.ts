import { revalidatePath } from 'next/cache';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { recordAuditEvent } from '@/lib/audit/audit.service';
import { executeWithIdempotency } from '@/lib/api/idempotency';
import { clampPageSize, decodeCursor, encodeCursor } from '@/lib/api/pagination';
import {
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
} from '@/lib/api/errors';
import {
  canTransitionConceptVersionStatus,
  type ConceptVersionStatus,
  type adminContentQuerySchema,
  type createConceptSchema,
  type createConceptVersionSchema,
  type replaceSectionsSchema,
  type reviewDecisionSchema,
  type updateConceptSchema,
} from '@/lib/validation/content.schemas';
import type { z } from 'zod';

type AdminContentQuery = z.infer<typeof adminContentQuerySchema>;
type CreateConceptInput = z.infer<typeof createConceptSchema>;
type UpdateConceptInput = z.infer<typeof updateConceptSchema>;
type CreateVersionInput = z.infer<typeof createConceptVersionSchema>;
type ReplaceSectionsInput = z.infer<typeof replaceSectionsSchema>;
type ReviewDecisionInput = z.infer<typeof reviewDecisionSchema>;

export async function listAdminContent(query: AdminContentQuery) {
  const admin = createSupabaseAdminClient();
  const limit = clampPageSize(query.limit, 20, 100);
  const cursor = decodeCursor(query.cursor);

  let req = admin
    .from('concepts')
    .select('id, title, slug, concept_type, category, difficulty, status, current_version_id, created_at, updated_at')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit + 1);

  if (query.status) {
    req = req.eq('status', query.status);
  }
  if (query.conceptType) {
    req = req.eq('concept_type', query.conceptType);
  }
  if (query.search) {
    const escaped = query.search.replace(/[%_]/g, '');
    if (escaped) {
      req = req.or(`title.ilike.%${escaped}%,slug.ilike.%${escaped}%`);
    }
  }
  if (cursor) {
    req = req.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await req;
  if (error) throw error;

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];

  return {
    items,
    pagination: {
      nextCursor: hasMore && last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
      hasMore,
    },
  };
}

export async function createConceptWithDraft(actorId: string, input: CreateConceptInput) {
  const admin = createSupabaseAdminClient();

  const { data: existingSlug } = await admin
    .from('concepts')
    .select('id')
    .eq('slug', input.slug)
    .maybeSingle();

  if (existingSlug) {
    throw new ConflictError(`A concept with slug "${input.slug}" already exists.`);
  }

  const { data: concept, error: conceptError } = await admin
    .from('concepts')
    .insert({
      title: input.title,
      slug: input.slug,
      concept_type: input.conceptType,
      category: input.category ?? null,
      difficulty: input.difficulty ?? null,
      short_description: input.shortDescription ?? null,
      status: 'draft',
      created_by: actorId,
    })
    .select('*')
    .single();

  if (conceptError) {
    if (conceptError.code === '23505') {
      throw new ConflictError(`A concept with slug "${input.slug}" already exists.`);
    }
    throw conceptError;
  }

  const { data: version, error: versionError } = await admin
    .from('concept_versions')
    .insert({
      concept_id: concept.id,
      version_number: 1,
      title_snapshot: input.title,
      summary: input.shortDescription ?? null,
      status: 'draft',
      created_by: actorId,
      change_summary: 'Initial draft version',
    })
    .select('*')
    .single();

  if (versionError) {
    await admin.from('concepts').delete().eq('id', concept.id);
    throw versionError;
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'concept.created',
    entityType: 'concept',
    entityId: concept.id,
    metadata: { slug: concept.slug, versionId: version.id, versionNumber: 1 },
  });

  return { concept, draftVersion: version };
}

export async function getConceptEditorialDetail(conceptId: string) {
  const admin = createSupabaseAdminClient();

  const { data: concept, error: conceptError } = await admin
    .from('concepts')
    .select('*')
    .eq('id', conceptId)
    .maybeSingle();

  if (conceptError) throw conceptError;
  if (!concept) throw new NotFoundError('Concept not found.');

  const { data: versions, error: versionsError } = await admin
    .from('concept_versions')
    .select('*')
    .eq('concept_id', conceptId)
    .order('version_number', { ascending: false });

  if (versionsError) throw versionsError;

  const latestVersion = versions?.[0] ?? null;
  let sections: unknown[] = [];
  let references: unknown[] = [];
  let reviews: unknown[] = [];

  if (latestVersion) {
    const { data: secRows, error: secError } = await admin
      .from('content_sections')
      .select('*, content_blocks(*)')
      .eq('concept_version_id', latestVersion.id)
      .order('sort_order', { ascending: true });

    if (secError) throw secError;
    sections = secRows ?? [];

    const { data: refRows, error: refError } = await admin
      .from('content_references')
      .select('*')
      .eq('concept_version_id', latestVersion.id)
      .order('created_at', { ascending: true });

    if (refError) throw refError;
    references = refRows ?? [];

    const { data: revRows, error: revError } = await admin
      .from('content_reviews')
      .select('*')
      .eq('concept_version_id', latestVersion.id)
      .order('created_at', { ascending: false });

    if (revError) throw revError;
    reviews = revRows ?? [];
  }

  return {
    concept,
    versions: versions ?? [],
    activeVersion: latestVersion,
    sections,
    references,
    reviews,
  };
}

export async function updateConceptMetadata(
  actorId: string,
  conceptId: string,
  input: UpdateConceptInput,
) {
  const admin = createSupabaseAdminClient();

  const { data: existing, error: fetchError } = await admin
    .from('concepts')
    .select('*')
    .eq('id', conceptId)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existing) throw new NotFoundError('Concept not found.');

  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.conceptType !== undefined) patch.concept_type = input.conceptType;
  if (input.category !== undefined) patch.category = input.category;
  if (input.difficulty !== undefined) patch.difficulty = input.difficulty;
  if (input.shortDescription !== undefined) patch.short_description = input.shortDescription;
  if (input.status !== undefined) patch.status = input.status;

  const { data: updated, error: updateError } = await admin
    .from('concepts')
    .update(patch)
    .eq('id', conceptId)
    .select('*')
    .single();

  if (updateError) throw updateError;

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'concept.metadata_updated',
    entityType: 'concept',
    entityId: conceptId,
    metadata: { updatedFields: Object.keys(patch) },
  });

  return updated;
}

export async function createNewConceptDraftVersion(
  actorId: string,
  conceptId: string,
  input: CreateVersionInput,
) {
  const admin = createSupabaseAdminClient();

  const { data: concept, error: conceptError } = await admin
    .from('concepts')
    .select('*')
    .eq('id', conceptId)
    .maybeSingle();

  if (conceptError) throw conceptError;
  if (!concept) throw new NotFoundError('Concept not found.');

  const { data: existingVersions, error: verError } = await admin
    .from('concept_versions')
    .select('*')
    .eq('concept_id', conceptId)
    .order('version_number', { ascending: false });

  if (verError) throw verError;

  const activeDraft = (existingVersions ?? []).find(
    (v) => v.status === 'draft' || v.status === 'in_review' || v.status === 'changes_requested',
  );
  if (activeDraft) {
    throw new ConflictError(
      `An open editorial version (v${activeDraft.version_number}, status: ${activeDraft.status}) already exists.`,
    );
  }

  const nextNumber = ((existingVersions?.[0]?.version_number as number | undefined) ?? 0) + 1;
  const sourceVersionId = input.fromVersionId ?? concept.current_version_id ?? existingVersions?.[0]?.id;
  const sourceVersion = (existingVersions ?? []).find((v) => v.id === sourceVersionId);

  const { data: created, error: createError } = await admin
    .from('concept_versions')
    .insert({
      concept_id: conceptId,
      version_number: nextNumber,
      title_snapshot: sourceVersion?.title_snapshot ?? concept.title,
      summary: sourceVersion?.summary ?? concept.short_description,
      understand_intro: sourceVersion?.understand_intro ?? null,
      revision_summary: sourceVersion?.revision_summary ?? null,
      status: 'draft',
      created_by: actorId,
      change_summary: input.changeSummary ?? `Draft v${nextNumber}`,
    })
    .select('*')
    .single();

  if (createError) throw createError;

  // Clone sections & blocks from source version so published version stays immutable
  if (sourceVersion) {
    const { data: sourceSections } = await admin
      .from('content_sections')
      .select('*, content_blocks(*)')
      .eq('concept_version_id', sourceVersion.id)
      .order('sort_order', { ascending: true });

    for (const sec of sourceSections ?? []) {
      const { data: clonedSection, error: secInsErr } = await admin
        .from('content_sections')
        .insert({
          concept_version_id: created.id,
          section_key: sec.section_key,
          title: sec.title,
          mode_visibility: sec.mode_visibility,
          sort_order: sec.sort_order,
          is_toc_visible: sec.is_toc_visible,
        })
        .select('id')
        .single();

      if (secInsErr) throw secInsErr;

      const blocks = Array.isArray(sec.content_blocks) ? sec.content_blocks : [];
      if (blocks.length > 0) {
        const { error: blkInsErr } = await admin.from('content_blocks').insert(
          blocks.map((b: { block_type: string; sort_order: number; payload: unknown }) => ({
            section_id: clonedSection.id,
            block_type: b.block_type,
            sort_order: b.sort_order,
            payload: b.payload,
          })),
        );
        if (blkInsErr) throw blkInsErr;
      }
    }
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'concept_version.created',
    entityType: 'concept_version',
    entityId: created.id,
    metadata: { conceptId, versionNumber: nextNumber, copiedFromVersionId: sourceVersion?.id ?? null },
  });

  return created;
}

export async function replaceVersionSections(
  actorId: string,
  versionId: string,
  input: ReplaceSectionsInput,
) {
  const admin = createSupabaseAdminClient();

  const { data: version, error: verError } = await admin
    .from('concept_versions')
    .select('*')
    .eq('id', versionId)
    .maybeSingle();

  if (verError) throw verError;
  if (!version) throw new NotFoundError('Concept version not found.');

  if (version.status !== 'draft' && version.status !== 'changes_requested') {
    throw new ConflictError(
      `Cannot edit sections when concept version status is "${version.status}". Create a new draft version instead.`,
    );
  }

  // Validate unique sectionKeys and sortOrders inside payload
  const keys = new Set(input.sections.map((s) => s.sectionKey));
  if (keys.size !== input.sections.length) {
    throw new UnprocessableEntityError('Section keys within a concept version must be unique.');
  }

  const versionPatch: Record<string, unknown> = {};
  if (input.summary !== undefined) versionPatch.summary = input.summary;
  if (input.understandIntro !== undefined) versionPatch.understand_intro = input.understandIntro;
  if (input.revisionSummary !== undefined) versionPatch.revision_summary = input.revisionSummary;
  if (input.changeSummary !== undefined) versionPatch.change_summary = input.changeSummary;

  if (Object.keys(versionPatch).length > 0) {
    const { error: updErr } = await admin
      .from('concept_versions')
      .update(versionPatch)
      .eq('id', versionId);
    if (updErr) throw updErr;
  }

  const { error: delErr } = await admin
    .from('content_sections')
    .delete()
    .eq('concept_version_id', versionId);
  if (delErr) throw delErr;

  const insertedSections = [];
  for (const sec of input.sections) {
    const { data: createdSec, error: secErr } = await admin
      .from('content_sections')
      .insert({
        concept_version_id: versionId,
        section_key: sec.sectionKey,
        title: sec.title,
        mode_visibility: sec.modeVisibility,
        sort_order: sec.sortOrder,
        is_toc_visible: sec.isTocVisible,
      })
      .select('*')
      .single();

    if (secErr) throw secErr;

    const { data: createdBlocks, error: blkErr } = await admin
      .from('content_blocks')
      .insert(
        sec.blocks.map((blk) => ({
          section_id: createdSec.id,
          block_type: blk.blockType,
          sort_order: blk.sortOrder,
          payload: blk.payload,
        })),
      )
      .select('*');

    if (blkErr) throw blkErr;

    insertedSections.push({
      ...createdSec,
      blocks: createdBlocks ?? [],
    });
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'concept_version.sections_updated',
    entityType: 'concept_version',
    entityId: versionId,
    metadata: { sectionCount: insertedSections.length },
  });

  return { versionId, sections: insertedSections };
}

export async function submitConceptVersionForReview(actorId: string, versionId: string) {
  const admin = createSupabaseAdminClient();

  const { data: version, error: verError } = await admin
    .from('concept_versions')
    .select('*')
    .eq('id', versionId)
    .maybeSingle();

  if (verError) throw verError;
  if (!version) throw new NotFoundError('Concept version not found.');

  const currentStatus = version.status as ConceptVersionStatus;
  if (!canTransitionConceptVersionStatus(currentStatus, 'in_review')) {
    throw new ConflictError(
      `Cannot submit concept version for review from status "${currentStatus}".`,
    );
  }

  const { count: sectionCount, error: secErr } = await admin
    .from('content_sections')
    .select('id', { count: 'exact', head: true })
    .eq('concept_version_id', versionId);

  if (secErr) throw secErr;
  if (!sectionCount || sectionCount < 1) {
    throw new UnprocessableEntityError(
      'Concept version must contain at least one section before review submission.',
    );
  }

  const { data: updated, error: updErr } = await admin
    .from('concept_versions')
    .update({ status: 'in_review' })
    .eq('id', versionId)
    .select('*')
    .single();

  if (updErr) throw updErr;

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'concept_version.submitted_for_review',
    entityType: 'concept_version',
    entityId: versionId,
    metadata: { previousStatus: currentStatus },
  });

  return updated;
}

export async function reviewConceptVersion(
  actorId: string,
  versionId: string,
  input: ReviewDecisionInput,
) {
  const admin = createSupabaseAdminClient();

  const { data: version, error: verError } = await admin
    .from('concept_versions')
    .select('*')
    .eq('id', versionId)
    .maybeSingle();

  if (verError) throw verError;
  if (!version) throw new NotFoundError('Concept version not found.');

  const currentStatus = version.status as ConceptVersionStatus;
  if (!canTransitionConceptVersionStatus(currentStatus, input.decision)) {
    throw new ConflictError(
      `Invalid review transition from "${currentStatus}" to "${input.decision}".`,
    );
  }

  const { data: review, error: revErr } = await admin
    .from('content_reviews')
    .insert({
      concept_version_id: versionId,
      reviewer_id: actorId,
      decision: input.decision,
      review_notes: input.reviewNotes ?? null,
    })
    .select('*')
    .single();

  if (revErr) throw revErr;

  const { data: updated, error: updErr } = await admin
    .from('concept_versions')
    .update({
      status: input.decision,
      reviewed_by: actorId,
    })
    .eq('id', versionId)
    .select('*')
    .single();

  if (updErr) throw updErr;

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: `concept_version.${input.decision}`,
    entityType: 'concept_version',
    entityId: versionId,
    metadata: { reviewId: review.id },
  });

  return { version: updated, review };
}

export async function publishConceptVersion(
  actorId: string,
  versionId: string,
  idempotencyKey: string | null,
) {
  const admin = createSupabaseAdminClient();

  const result = await executeWithIdempotency({
    adminClient: admin,
    actorUserId: actorId,
    operation: `publish_concept_version:${versionId}`,
    idempotencyKey,
    payload: { versionId },
    execute: async () => {
      const { data, error } = await admin.rpc('publish_concept_version', {
        p_version_id: versionId,
        p_actor_id: actorId,
      });

      if (error) {
        throw new Error(error.message);
      }

      // Invalidate public learning caches after successful transaction
      try {
        revalidatePath('/learn');
        revalidatePath('/concepts/[conceptSlug]', 'page');
      } catch {
        // Safe no-op outside Next.js request cache context (e.g., unit tests)
      }

      return { status: 200, body: data };
    },
  });

  return result;
}
