import crypto from 'node:crypto';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { recordAuditEvent } from '@/lib/audit/audit.service';
import { ConflictError, NotFoundError, UnprocessableEntityError } from '@/lib/api/errors';
import { canTransitionConceptVersionStatus, type ConceptVersionStatus } from '@/lib/validation/content.schemas';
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
import {
  appendPreviewAudit,
  createPreviewConcept,
  createPreviewLab,
  createPreviewQuestion,
  createPreviewTaxonomyItem,
  deletePreviewAsset,
  deletePreviewConcept,
  deletePreviewLab,
  deletePreviewQuestion,
  deletePreviewTaxonomyItem,
  getStudioPreviewState,
  registerPreviewAsset,
  updatePreviewConcept,
  updatePreviewLab,
  updatePreviewQuestion,
  updatePreviewSettings,
  updatePreviewTaxonomyItem,
  updatePreviewUser,
} from './studio-preview-store';
import type {
  AdminDashboardOverview,
  PendingReviewItem,
  PlatformSettingsMap,
  StudioAssetRecord,
  StudioConceptRecord,
  StudioLabRecord,
  StudioQuestionRecord,
  StudioTaxonomyData,
  StudioUserRecord,
} from './studio.types';

function previewOverview(): AdminDashboardOverview {
  const store = getStudioPreviewState();
  const pendingReviews: PendingReviewItem[] = [];

  for (const c of store.concepts) {
    const latest = c.versions[0];
    if (latest && (latest.status === 'in_review' || latest.status === 'changes_requested')) {
      pendingReviews.push({
        id: c.id,
        kind: 'concept',
        title: c.title,
        status: latest.status,
        subtitle: `v${latest.versionNumber} • ${c.domainSlug}`,
        updatedAt: c.updatedAt,
        href: `/admin/content/${c.id}`,
      });
    }
  }
  for (const q of store.questions) {
    if (q.status === 'in_review' || q.status === 'changes_requested') {
      pendingReviews.push({
        id: q.questionId,
        kind: 'question',
        title: `${q.questionCode}: ${q.stem.slice(0, 72)}`,
        status: q.status,
        subtitle: `${q.questionType.toUpperCase()} • ${q.domainSlug}`,
        updatedAt: q.updatedAt,
        href: '/admin/questions',
      });
    }
  }
  for (const l of store.labs) {
    if (l.status === 'in_review' || l.status === 'draft') {
      pendingReviews.push({
        id: l.id,
        kind: 'lab',
        title: l.title,
        status: l.status,
        subtitle: `${l.verificationStatus} • ${l.domainSlug}`,
        updatedAt: l.updatedAt,
        href: '/admin/labs',
      });
    }
  }

  return {
    mode: 'preview',
    totalUsersCount: store.users.length > 0 ? store.users.length : null,
    stats: {
      pathsTotal: store.paths.length,
      domainsTotal: store.domains.length,
      topicsTotal: store.topics.length,
      conceptsTotal: store.concepts.length,
      conceptsPublished: store.concepts.filter((c) => c.status === 'published').length,
      conceptsDraft: store.concepts.filter((c) => c.status === 'draft').length,
      conceptsInReview: store.concepts.filter((c) => c.versions[0]?.status === 'in_review').length,
      questionsTotal: store.questions.length,
      questionsPublished: store.questions.filter((q) => q.status === 'published').length,
      labsTotal: store.labs.length,
      labsPublished: store.labs.filter((l) => l.status === 'published').length,
      labsVerifiedTested: store.labs.filter((l) => l.verificationStatus === 'verified_tested').length,
      labsPendingVerification: store.labs.filter((l) => l.verificationStatus !== 'verified_tested').length,
      assetsTotal: store.assets.length,
    },
    pendingReviews,
    recentActivity: store.auditEvents.slice(0, 12),
  };
}

export async function getAdminDashboardOverview(): Promise<AdminDashboardOverview> {
  if (!isSupabaseConfigured()) {
    return previewOverview();
  }

  const admin = createSupabaseAdminClient();
  const [
    usersRes,
    pathsRes,
    domainsRes,
    topicsRes,
    conceptsRes,
    versionsRes,
    questionsRes,
    labsRes,
    assetsRes,
    auditRes,
  ] = await Promise.all([
    admin.from('profiles').select('id', { count: 'exact', head: true }),
    admin.from('certification_paths').select('id', { count: 'exact', head: true }),
    admin.from('domains').select('id', { count: 'exact', head: true }),
    admin.from('topics').select('id', { count: 'exact', head: true }),
    admin.from('concepts').select('id, title, slug, status, updated_at'),
    admin.from('concept_versions').select('id, concept_id, version_number, status, updated_at').eq('status', 'in_review'),
    admin.from('question_versions').select('id, question_id, status, stem, updated_at'),
    admin.from('labs').select('id, title, slug, status, verification_status, updated_at'),
    admin.from('media_assets').select('id', { count: 'exact', head: true }),
    admin.from('audit_events').select('id, actor_user_id, action, entity_type, entity_id, metadata, created_at').order('created_at', { ascending: false }).limit(12),
  ]);

  const concepts = conceptsRes.data ?? [];
  const inReviewVersions = versionsRes.data ?? [];
  const qVersions = questionsRes.data ?? [];
  const labs = labsRes.data ?? [];

  const pendingReviews: PendingReviewItem[] = [
    ...inReviewVersions.map((v) => {
      const parent = concepts.find((c) => c.id === v.concept_id);
      return {
        id: v.concept_id,
        kind: 'concept' as const,
        title: parent?.title ?? 'Concept Draft',
        status: v.status,
        subtitle: `v${v.version_number}`,
        updatedAt: v.updated_at,
        href: `/admin/content/${v.concept_id}`,
      };
    }),
    ...qVersions
      .filter((q) => q.status === 'in_review' || q.status === 'changes_requested')
      .map((q) => ({
        id: q.question_id,
        kind: 'question' as const,
        title: String(q.stem).slice(0, 72),
        status: q.status,
        subtitle: 'Practice Question',
        updatedAt: q.updated_at,
        href: '/admin/questions',
      })),
    ...labs
      .filter((l) => l.status === 'in_review' || l.status === 'draft')
      .map((l) => ({
        id: l.id,
        kind: 'lab' as const,
        title: l.title,
        status: l.status,
        subtitle: l.verification_status,
        updatedAt: l.updated_at,
        href: '/admin/labs',
      })),
  ];

  const recentActivity = (auditRes.data ?? []).map((row) => ({
    id: row.id,
    actorUserId: row.actor_user_id ?? 'system',
    actorLabel: row.actor_user_id ? `Admin (${String(row.actor_user_id).slice(0, 8)})` : 'System',
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id ?? '',
    summary: `${row.action} on ${row.entity_type}`,
    createdAt: row.created_at,
  }));

  return {
    mode: 'supabase',
    totalUsersCount: usersRes.count ?? 0,
    stats: {
      pathsTotal: pathsRes.count ?? 0,
      domainsTotal: domainsRes.count ?? 0,
      topicsTotal: topicsRes.count ?? 0,
      conceptsTotal: concepts.length,
      conceptsPublished: concepts.filter((c) => c.status === 'published').length,
      conceptsDraft: concepts.filter((c) => c.status === 'draft').length,
      conceptsInReview: inReviewVersions.length,
      questionsTotal: qVersions.length,
      questionsPublished: qVersions.filter((q) => q.status === 'published').length,
      labsTotal: labs.length,
      labsPublished: labs.filter((l) => l.status === 'published').length,
      labsVerifiedTested: labs.filter((l) => l.verification_status === 'verified_tested').length,
      labsPendingVerification: labs.filter((l) => l.verification_status !== 'verified_tested').length,
      assetsTotal: assetsRes.count ?? 0,
    },
    pendingReviews,
    recentActivity,
  };
}

export async function getStudioTaxonomy(): Promise<StudioTaxonomyData> {
  if (!isSupabaseConfigured()) {
    const store = getStudioPreviewState();
    return {
      mode: 'preview',
      paths: store.paths,
      domains: store.domains,
      topics: store.topics,
    };
  }

  const admin = createSupabaseAdminClient();
  const [pathsRes, domainsRes, topicsRes, mapRes] = await Promise.all([
    admin.from('certification_paths').select('*').order('sort_order', { ascending: true }),
    admin.from('domains').select('*').order('sort_order', { ascending: true }),
    admin.from('topics').select('*').order('sort_order', { ascending: true }),
    admin.from('topic_concepts').select('topic_id'),
  ]);

  if (pathsRes.error) throw pathsRes.error;
  if (domainsRes.error) throw domainsRes.error;
  if (topicsRes.error) throw topicsRes.error;

  const topicCountMap = new Map<string, number>();
  for (const row of mapRes.data ?? []) {
    topicCountMap.set(row.topic_id, (topicCountMap.get(row.topic_id) ?? 0) + 1);
  }

  const paths = (pathsRes.data ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description ?? '',
    certificationCode: p.certification_code,
    level: (p.level ?? 'beginner') as 'beginner' | 'intermediate' | 'advanced',
    status: p.status as 'draft' | 'published' | 'retired',
    sortOrder: p.sort_order,
  }));

  const pathSlugById = new Map(paths.map((p) => [p.id, p.slug]));

  const domains = (domainsRes.data ?? []).map((d) => ({
    id: d.id,
    pathId: d.path_id,
    pathSlug: pathSlugById.get(d.path_id) ?? '',
    slug: d.slug,
    title: d.title,
    description: d.description ?? '',
    examWeight: null,
    status: d.status as 'draft' | 'published' | 'retired',
    sortOrder: d.sort_order,
  }));

  const topics = (topicsRes.data ?? []).map((t) => ({
    id: t.id,
    domainId: t.domain_id,
    slug: t.slug,
    title: t.title,
    description: t.description ?? '',
    learningObjectives: Array.isArray(t.learning_objectives)
      ? (t.learning_objectives as string[])
      : [],
    status: t.status as 'draft' | 'published' | 'retired',
    sortOrder: t.sort_order,
    conceptCount: topicCountMap.get(t.id) ?? 0,
  }));

  return { mode: 'supabase', paths, domains, topics };
}

export async function createStudioTaxonomyItem(actorId: string, input: CreateTaxonomyInput) {
  if (!isSupabaseConfigured()) {
    return createPreviewTaxonomyItem(actorId, input);
  }
  const admin = createSupabaseAdminClient();
  if (input.kind === 'path') {
    const { data, error } = await admin
      .from('certification_paths')
      .insert({
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        certification_code: input.certificationCode ?? null,
        level: input.level,
        sort_order: input.sortOrder,
        status: input.status,
      })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new ConflictError(`Slug "${input.slug}" already exists.`);
      throw error;
    }
    await recordAuditEvent(admin, {
      actorUserId: actorId,
      action: 'taxonomy.path_created',
      entityType: 'certification_path',
      entityId: data.id,
    });
    return data;
  }

  if (input.kind === 'domain') {
    const { data, error } = await admin
      .from('domains')
      .insert({
        path_id: input.pathId,
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        sort_order: input.sortOrder,
        status: input.status,
      })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new ConflictError(`Domain slug or order conflict.`);
      throw error;
    }
    await recordAuditEvent(admin, {
      actorUserId: actorId,
      action: 'taxonomy.domain_created',
      entityType: 'domain',
      entityId: data.id,
    });
    return data;
  }

  const { data, error } = await admin
    .from('topics')
    .insert({
      domain_id: input.domainId,
      title: input.title,
      slug: input.slug,
      description: input.description ?? null,
      learning_objectives: input.learningObjectives,
      sort_order: input.sortOrder,
      status: input.status,
    })
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') throw new ConflictError(`Topic slug or order conflict.`);
    throw error;
  }
  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'taxonomy.topic_created',
    entityType: 'topic',
    entityId: data.id,
  });
  return data;
}

export async function updateStudioTaxonomyItem(
  actorId: string,
  kind: 'path' | 'domain' | 'topic',
  itemId: string,
  input: UpdateTaxonomyInput,
) {
  if (!isSupabaseConfigured()) {
    return updatePreviewTaxonomyItem(actorId, kind, itemId, input);
  }
  const admin = createSupabaseAdminClient();
  const table =
    kind === 'path' ? 'certification_paths' : kind === 'domain' ? 'domains' : 'topics';
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.description !== undefined) patch.description = input.description;
  if (input.sortOrder !== undefined) patch.sort_order = input.sortOrder;
  if (input.status !== undefined) patch.status = input.status;
  if (kind === 'path') {
    if (input.certificationCode !== undefined) patch.certification_code = input.certificationCode;
    if (input.level !== undefined) patch.level = input.level;
  }
  if (kind === 'topic' && input.learningObjectives !== undefined) {
    patch.learning_objectives = input.learningObjectives;
  }

  const { data, error } = await admin
    .from(table)
    .update(patch)
    .eq('id', itemId)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new NotFoundError(`${kind} not found.`);

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: `taxonomy.${kind}_updated`,
    entityType: kind,
    entityId: itemId,
  });
  return data;
}

export async function deleteStudioTaxonomyItem(
  actorId: string,
  kind: 'path' | 'domain' | 'topic',
  itemId: string,
) {
  if (!isSupabaseConfigured()) {
    return deletePreviewTaxonomyItem(actorId, kind, itemId);
  }
  const admin = createSupabaseAdminClient();
  const table =
    kind === 'path' ? 'certification_paths' : kind === 'domain' ? 'domains' : 'topics';
  const { error } = await admin.from(table).delete().eq('id', itemId);
  if (error) {
    if (error.code === '23503') {
      throw new ConflictError(`Cannot delete ${kind} while child records reference it.`);
    }
    throw error;
  }
  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: `taxonomy.${kind}_deleted`,
    entityType: kind,
    entityId: itemId,
  });
  return { deletedId: itemId };
}

export async function listStudioConcepts(filter?: { search?: string; status?: string }) {
  if (!isSupabaseConfigured()) {
    const store = getStudioPreviewState();
    const search = (filter?.search ?? '').trim().toLowerCase();
    return store.concepts.filter((c) => {
      if (filter?.status && filter.status !== 'all') {
        const matchStatus = c.status === filter.status || c.versions[0]?.status === filter.status;
        if (!matchStatus) return false;
      }
      if (
        search &&
        !c.title.toLowerCase().includes(search) &&
        !c.slug.toLowerCase().includes(search) &&
        !c.category.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    });
  }

  const admin = createSupabaseAdminClient();
  const { data: concepts, error } = await admin
    .from('concepts')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw error;

  const { data: versions } = await admin
    .from('concept_versions')
    .select('*')
    .order('version_number', { ascending: false });

  const search = (filter?.search ?? '').trim().toLowerCase();
  const items: StudioConceptRecord[] = (concepts ?? []).map((c) => {
    const cVersions = (versions ?? [])
      .filter((v) => v.concept_id === c.id)
      .map((v) => ({
        versionId: v.id,
        versionNumber: v.version_number,
        status: v.status as ConceptVersionStatus,
        understandIntro: v.summary ?? '',
        revisionSummary: v.summary ?? '',
        memoryTricks: [],
        sourceLectures: 'Supabase Concept',
        reviewNotes: v.review_notes,
        changeSummary: v.change_summary,
        sections: [],
        createdAt: v.created_at,
        updatedAt: v.updated_at,
        publishedAt: v.published_at,
      }));
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      conceptType: c.concept_type,
      category: c.category ?? 'Core AWS',
      difficulty: (c.difficulty ?? 'beginner') as 'beginner' | 'intermediate' | 'advanced',
      domainSlug: 'cloud-technology-and-services',
      topicSlug: 'compute-ec2-lambda',
      shortDescription: c.short_description ?? '',
      status: c.status,
      currentVersionNumber: cVersions[0]?.versionNumber ?? 1,
      versions: cVersions,
      updatedAt: c.updated_at,
    };
  });

  return items.filter((c) => {
    if (filter?.status && filter.status !== 'all') {
      if (c.status !== filter.status && c.versions[0]?.status !== filter.status) return false;
    }
    if (
      search &&
      !c.title.toLowerCase().includes(search) &&
      !c.slug.toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });
}

export async function getStudioConcept(conceptIdOrSlug: string): Promise<StudioConceptRecord> {
  if (!isSupabaseConfigured()) {
    const found = getStudioPreviewState().concepts.find(
      (c) => c.id === conceptIdOrSlug || c.slug === conceptIdOrSlug,
    );
    if (!found) throw new NotFoundError('Concept not found.');
    return found;
  }

  const all = await listStudioConcepts();
  const found = all.find((c) => c.id === conceptIdOrSlug || c.slug === conceptIdOrSlug);
  if (!found) throw new NotFoundError('Concept not found.');

  const admin = createSupabaseAdminClient();
  const latest = found.versions[0];
  if (latest) {
    const { data: secs } = await admin
      .from('content_sections')
      .select('*, content_blocks(*)')
      .eq('concept_version_id', latest.versionId)
      .order('sort_order', { ascending: true });
    latest.sections = (secs ?? []).map((sec) => ({
      id: sec.id,
      sectionKey: sec.section_key,
      title: sec.title,
      modeVisibility: sec.mode_visibility,
      blocks: ((sec.content_blocks as Array<Record<string, unknown>>) ?? [])
        .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
        .map((blk) => ({
          id: String(blk.id),
          blockType: blk.block_type as StudioConceptRecord['versions'][number]['sections'][number]['blocks'][number]['blockType'],
          payload: (blk.payload as Record<string, unknown>) ?? {},
        })),
    }));
  }
  return found;
}

export async function createStudioConcept(actorId: string, input: StudioConceptCreateInput) {
  if (!isSupabaseConfigured()) {
    return createPreviewConcept(actorId, input);
  }
  const admin = createSupabaseAdminClient();
  const { data: concept, error } = await admin
    .from('concepts')
    .insert({
      title: input.title,
      slug: input.slug,
      concept_type: input.conceptType,
      category: input.category ?? null,
      difficulty: input.difficulty,
      short_description: input.shortDescription,
      status: 'draft',
      created_by: actorId,
    })
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') throw new ConflictError(`Concept slug "${input.slug}" already exists.`);
    throw error;
  }

  const { data: ver, error: verErr } = await admin
    .from('concept_versions')
    .insert({
      concept_id: concept.id,
      version_number: 1,
      title_snapshot: input.title,
      summary: input.shortDescription,
      status: 'draft',
      created_by: actorId,
      change_summary: 'Initial draft version',
    })
    .select('*')
    .single();
  if (verErr) throw verErr;

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'concept.created',
    entityType: 'concept',
    entityId: concept.id,
    metadata: { versionId: ver.id },
  });
  return getStudioConcept(concept.id);
}

export async function updateStudioConcept(
  actorId: string,
  conceptIdOrSlug: string,
  input: StudioConceptUpdateInput,
) {
  if (!isSupabaseConfigured()) {
    return updatePreviewConcept(actorId, conceptIdOrSlug, input);
  }

  const admin = createSupabaseAdminClient();
  const detail = await getStudioConcept(conceptIdOrSlug);
  const latest = detail.versions[0];
  if (!latest) throw new NotFoundError('No concept version found.');

  if (input.workflowAction === 'unpublish') {
    await admin.from('concepts').update({ status: 'draft' }).eq('id', detail.id);
    await recordAuditEvent(admin, {
      actorUserId: actorId,
      action: 'concept.unpublished',
      entityType: 'concept',
      entityId: detail.id,
    });
    return getStudioConcept(detail.id);
  }

  if (input.workflowAction === 'create_new_version') {
    const nextNum = latest.versionNumber + 1;
    const { data: createdVer, error } = await admin
      .from('concept_versions')
      .insert({
        concept_id: detail.id,
        version_number: nextNum,
        title_snapshot: input.title ?? detail.title,
        summary: input.shortDescription ?? detail.shortDescription,
        status: 'draft',
        created_by: actorId,
        change_summary: input.changeSummary ?? `Draft v${nextNum}`,
      })
      .select('*')
      .single();
    if (error) throw error;
    await recordAuditEvent(admin, {
      actorUserId: actorId,
      action: 'concept_version.created',
      entityType: 'concept_version',
      entityId: createdVer.id,
    });
    return getStudioConcept(detail.id);
  }

  if (
    latest.status === 'published' &&
    (input.sections !== undefined || input.understandIntro !== undefined || input.revisionSummary !== undefined)
  ) {
    throw new ConflictError('Published concept versions are immutable. Create a new draft version first.');
  }

  if (input.title !== undefined || input.shortDescription !== undefined || input.category !== undefined || input.difficulty !== undefined) {
    await admin
      .from('concepts')
      .update({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.shortDescription !== undefined ? { short_description: input.shortDescription } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
      })
      .eq('id', detail.id);
  }

  if (input.workflowAction && input.workflowAction !== 'save_draft') {
    const actionMap = {
      submit_review: 'in_review',
      approve: 'approved',
      request_changes: 'changes_requested',
      reject: 'rejected',
      publish: 'published',
    } as const;
    const target = actionMap[input.workflowAction];
    if (!canTransitionConceptVersionStatus(latest.status, target)) {
      throw new ConflictError(`Invalid transition from "${latest.status}" to "${target}".`);
    }
    if (target === 'published') {
      const { error } = await admin.rpc('publish_concept_version', {
        p_version_id: latest.versionId,
        p_actor_id: actorId,
      });
      if (error) throw error;
    } else {
      const { error } = await admin
        .from('concept_versions')
        .update({
          status: target,
          reviewed_by: actorId,
          review_notes: input.reviewNotes ?? null,
        })
        .eq('id', latest.versionId);
      if (error) throw error;
      await recordAuditEvent(admin, {
        actorUserId: actorId,
        action: `concept_version.${target}`,
        entityType: 'concept_version',
        entityId: latest.versionId,
      });
    }
  }

  return getStudioConcept(detail.id);
}

export async function deleteStudioConcept(actorId: string, conceptIdOrSlug: string) {
  if (!isSupabaseConfigured()) {
    return deletePreviewConcept(actorId, conceptIdOrSlug);
  }
  const admin = createSupabaseAdminClient();
  const detail = await getStudioConcept(conceptIdOrSlug);
  const { error } = await admin.from('concepts').delete().eq('id', detail.id);
  if (error) throw error;
  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'concept.deleted',
    entityType: 'concept',
    entityId: detail.id,
  });
  return { deletedId: detail.id };
}

export async function listStudioQuestions(filter?: {
  search?: string;
  status?: string;
  domainSlug?: string;
}): Promise<StudioQuestionRecord[]> {
  if (!isSupabaseConfigured()) {
    const store = getStudioPreviewState();
    const search = (filter?.search ?? '').trim().toLowerCase();
    return store.questions.filter((q) => {
      if (filter?.status && filter.status !== 'all' && q.status !== filter.status) return false;
      if (filter?.domainSlug && filter.domainSlug !== 'all' && q.domainSlug !== filter.domainSlug) return false;
      if (
        search &&
        !q.stem.toLowerCase().includes(search) &&
        !q.questionCode.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    });
  }

  const admin = createSupabaseAdminClient();
  const { data: rows, error } = await admin
    .from('questions')
    .select('*, question_versions(*, question_options(*))')
    .order('created_at', { ascending: false });
  if (error) throw error;

  const items: StudioQuestionRecord[] = (rows ?? []).map((q) => {
    const versions = ((q.question_versions as Array<Record<string, unknown>>) ?? []).sort(
      (a, b) => Number(b.version_number ?? 0) - Number(a.version_number ?? 0),
    );
    const ver = versions[0] ?? {};
    const options = ((ver.question_options as Array<Record<string, unknown>>) ?? [])
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
      .map((o) => ({
        optionKey: String(o.option_key),
        optionText: String(o.option_text),
        isCorrect: Boolean(o.is_correct),
        optionExplanation: String(o.option_explanation ?? ''),
        sortOrder: Number(o.sort_order ?? 0),
      }));

    return {
      questionId: String(q.id),
      questionVersionId: String(ver.id ?? ''),
      questionCode: String(q.question_code ?? q.id),
      questionType: (q.question_type ?? 'mcq_single') as 'mcq_single' | 'msq_multiple',
      versionNumber: Number(ver.version_number ?? 1),
      status: (ver.status ?? 'draft') as ConceptVersionStatus,
      pathSlug: 'aws-cloud-practitioner-clf-c02',
      domainSlug: String(ver.exam_domain_tag ?? 'cloud-concepts'),
      topicSlug: 'general',
      conceptSlug: null,
      stem: String(ver.stem ?? ''),
      scenarioContext: ver.scenario_context ? String(ver.scenario_context) : null,
      difficulty: (ver.difficulty ?? 'medium') as 'easy' | 'medium' | 'hard',
      explanation: String(ver.explanation ?? ''),
      examDomainTag: String(ver.exam_domain_tag ?? ''),
      sourceNote: ver.source_note ? String(ver.source_note) : null,
      verificationNotes: null,
      isOriginalPractice: true,
      options,
      updatedAt: String(ver.updated_at ?? q.created_at),
    };
  });

  const search = (filter?.search ?? '').trim().toLowerCase();
  return items.filter((q) => {
    if (filter?.status && filter.status !== 'all' && q.status !== filter.status) return false;
    if (filter?.domainSlug && filter.domainSlug !== 'all' && q.domainSlug !== filter.domainSlug) return false;
    if (search && !q.stem.toLowerCase().includes(search) && !q.questionCode.toLowerCase().includes(search)) return false;
    return true;
  });
}

export async function createStudioQuestion(actorId: string, input: StudioQuestionCreateInput) {
  if (!isSupabaseConfigured()) {
    return createPreviewQuestion(actorId, input);
  }
  const issues = validateQuestionPublishInvariants({
    questionType: input.questionType,
    explanation: input.explanation,
    options: input.options.map((o) => ({ is_correct: o.isCorrect })),
  });
  if (issues.length > 0) throw new UnprocessableEntityError(issues.join(' '));

  const admin = createSupabaseAdminClient();
  const { data: q, error: qErr } = await admin
    .from('questions')
    .insert({
      question_code: input.questionCode ?? `Q-${Date.now().toString().slice(-6)}`,
      question_type: input.questionType,
      is_original_practice: true,
      created_by: actorId,
    })
    .select('*')
    .single();
  if (qErr) throw qErr;

  const { data: ver, error: verErr } = await admin
    .from('question_versions')
    .insert({
      question_id: q.id,
      version_number: 1,
      stem: input.stem,
      scenario_context: input.scenarioContext ?? null,
      difficulty: input.difficulty,
      explanation: input.explanation,
      exam_domain_tag: input.examDomainTag ?? input.domainSlug,
      source_note: input.sourceNote ?? null,
      status: 'draft',
      created_by: actorId,
    })
    .select('*')
    .single();
  if (verErr) throw verErr;

  await admin.from('question_options').insert(
    input.options.map((o) => ({
      question_version_id: ver.id,
      option_key: o.optionKey,
      option_text: o.optionText,
      is_correct: o.isCorrect,
      option_explanation: o.optionExplanation ?? null,
      sort_order: o.sortOrder,
    })),
  );

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'question.created',
    entityType: 'question',
    entityId: q.id,
    metadata: { versionId: ver.id },
  });

  const list = await listStudioQuestions();
  return list.find((item) => item.questionId === q.id)!;
}

export async function updateStudioQuestion(
  actorId: string,
  questionId: string,
  input: StudioQuestionUpdateInput,
) {
  if (!isSupabaseConfigured()) {
    return updatePreviewQuestion(actorId, questionId, input);
  }
  const admin = createSupabaseAdminClient();
  const list = await listStudioQuestions();
  const existing = list.find((q) => q.questionId === questionId || q.questionVersionId === questionId);
  if (!existing) throw new NotFoundError('Question not found.');

  if (input.action === 'unpublish') {
    await admin.from('questions').update({ current_version_id: null }).eq('id', existing.questionId);
    await recordAuditEvent(admin, {
      actorUserId: actorId,
      action: 'question.unpublished',
      entityType: 'question',
      entityId: existing.questionId,
    });
    const refreshed = await listStudioQuestions();
    return refreshed.find((q) => q.questionId === existing.questionId)!;
  }

  if (input.action === 'publish') {
    const { error } = await admin.rpc('publish_question_version', {
      p_question_version_id: existing.questionVersionId,
      p_actor_id: actorId,
    });
    if (error) throw error;
    const refreshed = await listStudioQuestions();
    return refreshed.find((q) => q.questionId === existing.questionId)!;
  }

  if (existing.status === 'published' && input.action !== 'create_new_version') {
    throw new ConflictError('Published question versions are immutable. Create a new version first.');
  }

  const patch: Record<string, unknown> = {};
  if (input.stem !== undefined) patch.stem = input.stem;
  if (input.scenarioContext !== undefined) patch.scenario_context = input.scenarioContext;
  if (input.difficulty !== undefined) patch.difficulty = input.difficulty;
  if (input.explanation !== undefined) patch.explanation = input.explanation;
  if (input.examDomainTag !== undefined) patch.exam_domain_tag = input.examDomainTag;
  if (input.sourceNote !== undefined) patch.source_note = input.sourceNote;
  if (input.action === 'submit_review') patch.status = 'in_review';
  if (input.action === 'approve') patch.status = 'approved';

  if (Object.keys(patch).length > 0) {
    const { error } = await admin
      .from('question_versions')
      .update(patch)
      .eq('id', existing.questionVersionId);
    if (error) throw error;
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: `question.${input.action ?? 'updated'}`,
    entityType: 'question',
    entityId: existing.questionId,
  });

  const refreshed = await listStudioQuestions();
  return refreshed.find((q) => q.questionId === existing.questionId)!;
}

export async function deleteStudioQuestion(actorId: string, questionId: string) {
  if (!isSupabaseConfigured()) {
    return deletePreviewQuestion(actorId, questionId);
  }
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from('questions').delete().eq('id', questionId);
  if (error) throw error;
  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'question.deleted',
    entityType: 'question',
    entityId: questionId,
  });
  return { deletedId: questionId };
}

export async function listStudioLabs(): Promise<StudioLabRecord[]> {
  if (!isSupabaseConfigured()) {
    return getStudioPreviewState().labs;
  }
  const admin = createSupabaseAdminClient();
  const { data: rows, error } = await admin
    .from('labs')
    .select('*, lab_steps(*)')
    .order('sort_order', { ascending: true });
  if (error) throw error;

  return (rows ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    pathSlug: row.path_slug,
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'AWS Domain',
    topicSlug: 'compute-ec2-lambda',
    topicTitle: 'AWS Topic',
    relatedConceptSlug: row.related_concept_slug ?? 'aws-global-infrastructure',
    sourceLectures: 'Supabase Lab',
    awsServices: (row.aws_services as string[]) ?? [],
    requiredResources: (row.required_resources as string[]) ?? [],
    difficulty: row.difficulty,
    estimatedMinutes: row.estimated_minutes,
    verificationStatus: row.verification_status,
    verificationNote: row.verification_note ?? '',
    costWarning: row.cost_warning,
    safetyRules: (row.safety_rules as string[]) ?? [],
    learningObjectives: (row.learning_objectives as string[]) ?? [],
    prerequisites: (row.prerequisites as string[]) ?? [],
    diagramId: row.diagram_id ?? 'iam-access-flow',
    diagramTitle: 'Lab Architecture Flow',
    diagramCaption: 'Conceptual architecture overview.',
    steps: ((row.lab_steps as Array<Record<string, unknown>>) ?? [])
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
      .map((s) => ({
        id: String(s.id),
        stepNumber: Number(s.step_number ?? 1),
        stepKey: String(s.step_key ?? 'step-1'),
        title: String(s.title ?? ''),
        whatToDo: String(s.what_to_do ?? ''),
        whereToDoIt: String(s.where_to_do_it ?? ''),
        whyItMatters: String(s.why_it_matters ?? ''),
        howToVerify: String(s.how_to_verify ?? ''),
        commands: (s.commands as StudioLabRecord['steps'][number]['commands']) ?? [],
        expectedOutcome: String(s.expected_outcome ?? ''),
        warningNote: s.warning_note ? String(s.warning_note) : null,
      })),
    troubleshooting: (row.troubleshooting as StudioLabRecord['troubleshooting']) ?? [],
    cleanupChecklist: (row.cleanup_checklist as StudioLabRecord['cleanupChecklist']) ?? [],
    officialReferences: [],
    sortOrder: row.sort_order,
    status: row.status,
    updatedAt: row.updated_at,
  }));
}

export async function createStudioLab(actorId: string, input: StudioLabCreateInput) {
  if (!isSupabaseConfigured()) {
    return createPreviewLab(actorId, input);
  }
  const admin = createSupabaseAdminClient();
  const { data: lab, error } = await admin
    .from('labs')
    .insert({
      slug: input.slug,
      title: input.title,
      summary: input.summary,
      path_slug: input.pathSlug,
      related_concept_slug: input.relatedConceptSlug,
      aws_services: input.awsServices,
      required_resources: input.requiredResources,
      difficulty: input.difficulty,
      estimated_minutes: input.estimatedMinutes,
      verification_status:
        input.verificationStatus === 'verified_reference_pending_lab_test'
          ? 'verified_reference_pending_lab_test'
          : 'draft_pending_lab_test',
      verification_note: input.verificationNote,
      cost_warning: input.costWarning,
      safety_rules: input.safetyRules,
      learning_objectives: input.learningObjectives,
      prerequisites: input.prerequisites,
      diagram_id: input.diagramId,
      troubleshooting: input.troubleshooting,
      cleanup_checklist: input.cleanupChecklist,
      status: 'draft',
      sort_order: input.sortOrder,
      created_by: actorId,
    })
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') throw new ConflictError(`Lab slug "${input.slug}" already exists.`);
    throw error;
  }

  await admin.from('lab_steps').insert(
    input.steps.map((s, idx) => ({
      lab_id: lab.id,
      step_number: idx + 1,
      step_key: s.stepKey,
      title: s.title,
      what_to_do: s.whatToDo,
      where_to_do_it: s.whereToDoIt,
      why_it_matters: s.whyItMatters,
      how_to_verify: s.howToVerify,
      commands: s.commands,
      expected_outcome: s.expectedOutcome,
      warning_note: s.warningNote,
      sort_order: idx,
    })),
  );

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'lab.created',
    entityType: 'lab',
    entityId: lab.id,
  });

  const labs = await listStudioLabs();
  return labs.find((l) => l.id === lab.id)!;
}

export async function updateStudioLab(actorId: string, labId: string, input: StudioLabUpdateInput) {
  if (!isSupabaseConfigured()) {
    return updatePreviewLab(actorId, labId, input);
  }
  const admin = createSupabaseAdminClient();
  const labs = await listStudioLabs();
  const existing = labs.find((l) => l.id === labId || l.slug === labId);
  if (!existing) throw new NotFoundError('Guided lab not found.');

  if (
    input.verificationStatus === 'verified_tested' &&
    existing.verificationStatus !== 'verified_tested' &&
    input.manualAwsExecutionConfirmed !== true
  ) {
    throw new UnprocessableEntityError(
      'Cannot mark a lab as verified_tested without explicit manual AWS execution confirmation.',
    );
  }

  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.summary !== undefined) patch.summary = input.summary;
  if (input.awsServices !== undefined) patch.aws_services = input.awsServices;
  if (input.requiredResources !== undefined) patch.required_resources = input.requiredResources;
  if (input.difficulty !== undefined) patch.difficulty = input.difficulty;
  if (input.estimatedMinutes !== undefined) patch.estimated_minutes = input.estimatedMinutes;
  if (input.verificationStatus !== undefined) patch.verification_status = input.verificationStatus;
  if (input.verificationNote !== undefined) patch.verification_note = input.verificationNote;
  if (input.costWarning !== undefined) patch.cost_warning = input.costWarning;
  if (input.safetyRules !== undefined) patch.safety_rules = input.safetyRules;
  if (input.learningObjectives !== undefined) patch.learning_objectives = input.learningObjectives;
  if (input.prerequisites !== undefined) patch.prerequisites = input.prerequisites;
  if (input.cleanupChecklist !== undefined) patch.cleanup_checklist = input.cleanupChecklist;
  if (input.status !== undefined) patch.status = input.status;

  if (Object.keys(patch).length > 0) {
    const { error } = await admin.from('labs').update(patch).eq('id', existing.id);
    if (error) throw error;
  }

  if (input.steps !== undefined) {
    await admin.from('lab_steps').delete().eq('lab_id', existing.id);
    await admin.from('lab_steps').insert(
      input.steps.map((s, idx) => ({
        lab_id: existing.id,
        step_number: idx + 1,
        step_key: s.stepKey,
        title: s.title,
        what_to_do: s.whatToDo,
        where_to_do_it: s.whereToDoIt,
        why_it_matters: s.whyItMatters,
        how_to_verify: s.howToVerify,
        commands: s.commands,
        expected_outcome: s.expectedOutcome,
        warning_note: s.warningNote,
        sort_order: idx,
      })),
    );
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'lab.updated',
    entityType: 'lab',
    entityId: existing.id,
  });

  const refreshed = await listStudioLabs();
  return refreshed.find((l) => l.id === existing.id)!;
}

export async function deleteStudioLab(actorId: string, labId: string) {
  if (!isSupabaseConfigured()) {
    return deletePreviewLab(actorId, labId);
  }
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from('labs').delete().eq('id', labId);
  if (error) throw error;
  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'lab.deleted',
    entityType: 'lab',
    entityId: labId,
  });
  return { deletedId: labId };
}

export async function listStudioAssets(): Promise<{ mode: 'supabase' | 'preview'; items: StudioAssetRecord[] }> {
  if (!isSupabaseConfigured()) {
    return { mode: 'preview', items: getStudioPreviewState().assets };
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('media_assets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return {
    mode: 'supabase',
    items: (data ?? []).map((a) => ({
      id: a.id,
      bucketName: a.bucket_name,
      objectPath: a.object_path,
      assetType: a.asset_type === 'pdf' || a.asset_type === 'other' ? 'document' : a.asset_type,
      mimeType: a.mime_type,
      fileSizeBytes: a.file_size_bytes,
      originalFilename: a.original_filename,
      altText: a.alt_text ?? '',
      description: null,
      visibility: a.visibility,
      noYoutubeScreenshotsAttested: true,
      createdAt: a.created_at,
    })),
  };
}

export async function registerStudioAsset(actorId: string, input: StudioAssetRegisterInput) {
  if (!isSupabaseConfigured()) {
    return registerPreviewAsset(actorId, input);
  }
  const admin = createSupabaseAdminClient();
  const safeName = input.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '-');
  const dbAssetType = input.assetType === 'document' ? 'pdf' : input.assetType;
  const objectPath = `${input.assetType}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName}`;
  const { data, error } = await admin
    .from('media_assets')
    .insert({
      bucket_name: input.bucketName,
      object_path: objectPath,
      asset_type: dbAssetType,
      mime_type: input.mimeType,
      file_size_bytes: input.fileSizeBytes,
      original_filename: input.originalFilename,
      alt_text: input.altText,
      visibility: input.bucketName === 'public-learning-assets' ? 'public' : 'private',
      uploaded_by: actorId,
    })
    .select('*')
    .single();
  if (error) throw error;
  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'asset.uploaded',
    entityType: 'media_asset',
    entityId: data.id,
    metadata: { noYoutubeScreenshotsAttested: input.noYoutubeScreenshotsAttested },
  });
  return data;
}

export async function deleteStudioAsset(actorId: string, assetId: string) {
  if (!isSupabaseConfigured()) {
    return deletePreviewAsset(actorId, assetId);
  }
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from('media_assets').delete().eq('id', assetId);
  if (error) throw error;
  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'asset.deleted',
    entityType: 'media_asset',
    entityId: assetId,
  });
  return { deletedId: assetId };
}

export async function listStudioUsers(): Promise<{ mode: 'supabase' | 'preview'; users: StudioUserRecord[] }> {
  if (!isSupabaseConfigured()) {
    return { mode: 'preview', users: getStudioPreviewState().users };
  }
  const admin = createSupabaseAdminClient();
  const [profilesRes, rolesRes] = await Promise.all([
    admin.from('profiles').select('id, email, display_name, account_status, created_at').order('created_at', { ascending: false }),
    admin.from('user_roles').select('user_id, role'),
  ]);
  if (profilesRes.error) throw profilesRes.error;
  if (rolesRes.error) throw rolesRes.error;

  const roleByUser = new Map<string, 'user' | 'admin'>();
  for (const r of rolesRes.data ?? []) {
    if (r.role === 'admin') roleByUser.set(r.user_id, 'admin');
    else if (!roleByUser.has(r.user_id)) roleByUser.set(r.user_id, 'user');
  }

  return {
    mode: 'supabase',
    users: (profilesRes.data ?? []).map((p) => ({
      userId: p.id,
      email: p.email ?? '',
      displayName: p.display_name ?? p.email?.split('@')[0] ?? 'User',
      role: roleByUser.get(p.id) ?? 'user',
      accountStatus: (p.account_status ?? 'active') as 'active' | 'suspended',
      createdAt: p.created_at,
    })),
  };
}

export async function updateStudioUser(
  actorId: string,
  targetUserId: string,
  input: AdminUserUpdateInput,
) {
  if (actorId === targetUserId && (input.role === 'user' || input.accountStatus === 'suspended')) {
    throw new ConflictError('Administrators cannot demote or suspend their own active admin account.');
  }

  if (!isSupabaseConfigured()) {
    return updatePreviewUser(actorId, targetUserId, input);
  }

  const admin = createSupabaseAdminClient();
  if (input.accountStatus !== undefined) {
    const { error } = await admin
      .from('profiles')
      .update({ account_status: input.accountStatus })
      .eq('id', targetUserId);
    if (error) throw error;
  }

  if (input.role !== undefined) {
    await admin.from('user_roles').delete().eq('user_id', targetUserId);
    const { error } = await admin.from('user_roles').insert({
      user_id: targetUserId,
      role: input.role,
      assigned_by: actorId,
    });
    if (error) throw error;
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'user.access_updated',
    entityType: 'user',
    entityId: targetUserId,
    metadata: { role: input.role, accountStatus: input.accountStatus, reason: input.reason },
  });

  const { users } = await listStudioUsers();
  const updated = users.find((u) => u.userId === targetUserId);
  if (!updated) throw new NotFoundError('User account not found.');
  return updated;
}

export async function getStudioPlatformSettings(): Promise<{
  mode: 'supabase' | 'preview';
  settings: PlatformSettingsMap;
}> {
  if (!isSupabaseConfigured()) {
    return { mode: 'preview', settings: getStudioPreviewState().settings };
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.from('platform_settings').select('key, value');
  if (error) throw error;

  const map: PlatformSettingsMap = { ...getStudioPreviewState().settings };
  for (const row of data ?? []) {
    if (row.key === 'public_signup_enabled') map.public_signup_enabled = Boolean(row.value);
    if (row.key === 'practice_immediate_feedback_enabled') {
      map.practice_immediate_feedback_enabled = Boolean(row.value);
    }
    if (row.key === 'require_lab_cleanup_verification') {
      map.require_lab_cleanup_verification = Boolean(row.value);
    }
    if (row.key === 'editorial_policy_notice' && typeof row.value === 'string') {
      map.editorial_policy_notice = row.value;
    }
    if (row.key === 'default_practice_question_count' && typeof row.value === 'number') {
      map.default_practice_question_count = row.value;
    }
  }
  return { mode: 'supabase', settings: map };
}

export async function updateStudioPlatformSettings(
  actorId: string,
  input: PlatformSettingsUpdateInput,
): Promise<PlatformSettingsMap> {
  if (!isSupabaseConfigured()) {
    return updatePreviewSettings(actorId, input);
  }
  const admin = createSupabaseAdminClient();
  const entries = Object.entries(input).filter(([, v]) => v !== undefined);
  for (const [key, val] of entries) {
    const { error } = await admin.from('platform_settings').upsert({
      key,
      value: val,
      updated_by: actorId,
    });
    if (error) throw error;
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'platform_settings.updated',
    entityType: 'platform_settings',
    entityId: 'global',
    metadata: { updatedKeys: entries.map(([k]) => k) },
  });

  const refreshed = await getStudioPlatformSettings();
  return refreshed.settings;
}

export { appendPreviewAudit };
