import crypto from 'crypto';
import { type NextRequest, NextResponse } from 'next/server';
import {
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError,
  ValidationError,
} from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/require-user';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { z } from 'zod';
import type {
  listLabsQuerySchema,
  updateLabProgressSchema,
} from '@/lib/validation/lab.schemas';
import {
  ALL_GUIDED_LABS,
  filterGuidedLabs,
  getLabBySlugOrId,
} from './labs-catalog';
import type {
  GuidedLab,
  GuidedLabSummary,
  LabAttemptProgressDto,
  LabAttemptStatus,
  LabDifficulty,
  LabVerificationStatus,
} from './labs.types';

export const PREVIEW_LABS_COOKIE = 'concepts_labs_owner';

type ListLabsQuery = z.infer<typeof listLabsQuerySchema>;
type UpdateLabProgressInput = z.infer<typeof updateLabProgressSchema>;

export interface LabsActor {
  mode: 'supabase' | 'server_preview';
  ownerId: string;
}

const previewLabAttempts = new Map<string, Map<string, LabAttemptProgressDto>>();

export function clearPreviewLabStoreForTest(): void {
  previewLabAttempts.clear();
}

export async function resolveLabsActor(cookieOwnerId?: string): Promise<LabsActor> {
  if (isSupabaseConfigured()) {
    const user = await requireUser();
    return { mode: 'supabase', ownerId: user.userId };
  }
  return {
    mode: 'server_preview',
    ownerId: cookieOwnerId || crypto.randomUUID(),
  };
}

export async function resolveActorForLabsRequest(request: NextRequest): Promise<{
  actor: LabsActor;
  attachCookie: (response: NextResponse) => NextResponse;
}> {
  const existing = request.cookies.get(PREVIEW_LABS_COOKIE)?.value;
  const actor = await resolveLabsActor(existing);
  const shouldSetCookie = actor.mode === 'server_preview' && !existing;

  return {
    actor,
    attachCookie(response: NextResponse) {
      if (shouldSetCookie) {
        response.cookies.set(PREVIEW_LABS_COOKIE, actor.ownerId, {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          maxAge: 60 * 60 * 24 * 7,
        });
      }
      return response;
    },
  };
}

// =====================================================================
// 1. PUBLIC LAB DISCOVERY & DETAIL
// =====================================================================

export async function listPublishedLabs(
  query: ListLabsQuery,
): Promise<{
  source: 'supabase' | 'catalog';
  items: GuidedLabSummary[];
  availableServices: string[];
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: dbLabs, error } = await supabase
        .from('labs')
        .select(
          'id, slug, title, summary, path_slug, related_concept_slug, aws_services, difficulty, estimated_minutes, verification_status, cost_warning, sort_order, domains(slug, title), topics(slug, title), lab_steps(id)',
        )
        .eq('status', 'published')
        .order('sort_order', { ascending: true });

      if (!error && dbLabs && dbLabs.length > 0) {
        const mapped: GuidedLabSummary[] = dbLabs.map((row) => {
          const dom = Array.isArray(row.domains) ? row.domains[0] : row.domains;
          const top = Array.isArray(row.topics) ? row.topics[0] : row.topics;
          const cw = (row.cost_warning ?? {}) as { hasPotentialCharges?: boolean };
          const services = Array.isArray(row.aws_services)
            ? (row.aws_services as string[])
            : [];
          return {
            id: row.id,
            slug: row.slug,
            title: row.title,
            summary: row.summary,
            pathSlug: row.path_slug,
            domainSlug: dom?.slug ?? 'cloud-concepts',
            domainTitle: dom?.title ?? 'AWS Cloud',
            topicSlug: top?.slug ?? 'general',
            topicTitle: top?.title ?? 'Guided Lab',
            relatedConceptSlug: row.related_concept_slug ?? 'aws-global-infrastructure',
            sourceLectures: 'AWS Guided Lab',
            awsServices: services,
            difficulty: row.difficulty as LabDifficulty,
            estimatedMinutes: row.estimated_minutes,
            verificationStatus: row.verification_status as LabVerificationStatus,
            stepCount: Array.isArray(row.lab_steps) ? row.lab_steps.length : 0,
            hasPotentialCharges: Boolean(cw.hasPotentialCharges),
            sortOrder: row.sort_order,
          };
        });

        const filtered = mapped.filter((lab) => {
          if (query.pathSlug && lab.pathSlug !== query.pathSlug) return false;
          if (query.domainSlug && lab.domainSlug !== query.domainSlug) return false;
          if (query.topicSlug && lab.topicSlug !== query.topicSlug) return false;
          if (
            query.difficulty !== 'all' &&
            lab.difficulty !== query.difficulty
          ) {
            return false;
          }
          if (
            query.service &&
            !lab.awsServices.some((s) => s.toLowerCase().includes(query.service!.toLowerCase()))
          ) {
            return false;
          }
          if (query.q) {
            const ql = query.q.toLowerCase();
            if (
              !lab.title.toLowerCase().includes(ql) &&
              !lab.summary.toLowerCase().includes(ql) &&
              !lab.awsServices.some((s) => s.toLowerCase().includes(ql))
            ) {
              return false;
            }
          }
          return true;
        });

        const services = Array.from(new Set(mapped.flatMap((l) => l.awsServices))).sort();
        return { source: 'supabase', items: filtered, availableServices: services };
      }
    }
  }

  const items = filterGuidedLabs({
    pathSlug: query.pathSlug,
    domainSlug: query.domainSlug,
    topicSlug: query.topicSlug,
    service: query.service,
    difficulty: query.difficulty,
    q: query.q,
  });

  const availableServices = Array.from(
    new Set(ALL_GUIDED_LABS.flatMap((l) => l.awsServices)),
  ).sort();

  return {
    source: 'catalog',
    items,
    availableServices,
  };
}

export async function getPublishedLabBySlug(slug: string): Promise<{
  source: 'supabase' | 'catalog';
  lab: GuidedLab;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: row, error } = await supabase
        .from('labs')
        .select(
          '*, domains(slug, title), topics(slug, title), lab_steps(*)',
        )
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (!error && row) {
        const dom = Array.isArray(row.domains) ? row.domains[0] : row.domains;
        const top = Array.isArray(row.topics) ? row.topics[0] : row.topics;
        const rawSteps = Array.isArray(row.lab_steps) ? row.lab_steps : [];
        const sortedSteps = [...rawSteps].sort((a, b) => a.sort_order - b.sort_order);

        return {
          source: 'supabase',
          lab: {
            id: row.id,
            slug: row.slug,
            title: row.title,
            summary: row.summary,
            pathSlug: row.path_slug,
            domainSlug: dom?.slug ?? 'cloud-concepts',
            domainTitle: dom?.title ?? 'AWS Cloud',
            topicSlug: top?.slug ?? 'general',
            topicTitle: top?.title ?? 'Guided Lab',
            relatedConceptSlug: row.related_concept_slug ?? 'aws-global-infrastructure',
            sourceLectures: 'Published Guided Lab',
            awsServices: (row.aws_services as string[]) ?? [],
            requiredResources: (row.required_resources as string[]) ?? [],
            difficulty: row.difficulty as LabDifficulty,
            estimatedMinutes: row.estimated_minutes,
            verificationStatus: row.verification_status as LabVerificationStatus,
            verificationNote: row.verification_note ?? '',
            costWarning: row.cost_warning as GuidedLab['costWarning'],
            safetyRules: (row.safety_rules as string[]) ?? [],
            learningObjectives: (row.learning_objectives as string[]) ?? [],
            prerequisites: (row.prerequisites as string[]) ?? [],
            diagramId: row.diagram_id ?? 'aws-global-infrastructure',
            diagramTitle: 'AWS Lab Architecture',
            diagramCaption: '',
            steps: sortedSteps.map((s) => ({
              id: s.id,
              stepNumber: s.step_number,
              stepKey: s.step_key,
              title: s.title,
              whatToDo: s.what_to_do,
              whereToDoIt: s.where_to_do_it,
              whyItMatters: s.why_it_matters,
              howToVerify: s.how_to_verify,
              commands: (s.commands as GuidedLab['steps'][number]['commands']) ?? [],
              expectedOutcome: s.expected_outcome,
              warningNote: s.warning_note,
            })),
            troubleshooting: (row.troubleshooting as GuidedLab['troubleshooting']) ?? [],
            cleanupChecklist: (row.cleanup_checklist as GuidedLab['cleanupChecklist']) ?? [],
            officialReferences: [],
            sortOrder: row.sort_order,
          },
        };
      }
    }
  }

  const catalogLab = getLabBySlugOrId(slug);
  if (!catalogLab) {
    throw new NotFoundError('Guided lab not found.');
  }

  return {
    source: 'catalog',
    lab: catalogLab,
  };
}

// =====================================================================
// 2. LEARNER LAB PROGRESS & RESUME TRACKING (OWNER-SCOPED)
// =====================================================================

export async function listLearnerLabProgress(actor: LabsActor): Promise<{
  totalLabsCount: number;
  completedLabsCount: number;
  inProgressLabsCount: number;
  resumeLab: LabAttemptProgressDto | null;
  recommendedNextLab: GuidedLabSummary | null;
  attempts: LabAttemptProgressDto[];
}> {
  let attempts: LabAttemptProgressDto[] = [];

  if (actor.mode === 'supabase') {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      throw new UnprocessableEntityError('Supabase environment is not configured.');
    }

    const { data: rows, error } = await supabase
      .from('lab_attempts')
      .select(
        'lab_id, status, current_step_number, completed_step_numbers, checked_cleanup_ids, started_at, completed_at, last_viewed_at, labs(id, slug, title, lab_steps(id))',
      )
      .eq('user_id', actor.ownerId)
      .order('last_viewed_at', { ascending: false });

    if (!error && rows) {
      attempts = rows.map((r) => {
        const l = Array.isArray(r.labs) ? r.labs[0] : r.labs;
        return {
          labId: r.lab_id,
          labSlug: l?.slug ?? r.lab_id,
          labTitle: l?.title ?? 'Guided AWS Lab',
          totalSteps: Array.isArray(l?.lab_steps) ? l.lab_steps.length : 1,
          status: r.status as LabAttemptStatus,
          currentStepNumber: r.current_step_number,
          completedStepNumbers: Array.isArray(r.completed_step_numbers)
            ? (r.completed_step_numbers as number[])
            : [],
          checkedCleanupIds: Array.isArray(r.checked_cleanup_ids)
            ? (r.checked_cleanup_ids as string[])
            : [],
          startedAt: r.started_at,
          completedAt: r.completed_at,
          lastViewedAt: r.last_viewed_at,
        };
      });
    }
  } else {
    const store = previewLabAttempts.get(actor.ownerId);
    attempts = store
      ? Array.from(store.values()).sort((a, b) =>
          (b.lastViewedAt ?? '').localeCompare(a.lastViewedAt ?? ''),
        )
      : [];
  }

  const completedSlugs = new Set(
    attempts.filter((a) => a.status === 'completed').map((a) => a.labSlug),
  );
  const resumeLab =
    attempts.find((a) => a.status === 'in_progress') ?? attempts[0] ?? null;

  const catalogList = await listPublishedLabs({ difficulty: 'all' });
  const nextLab =
    catalogList.items.find((l) => !completedSlugs.has(l.slug)) ?? null;

  return {
    totalLabsCount: catalogList.items.length,
    completedLabsCount: completedSlugs.size,
    inProgressLabsCount: attempts.filter((a) => a.status === 'in_progress').length,
    resumeLab,
    recommendedNextLab: nextLab,
    attempts,
  };
}

export async function getLearnerSingleLabProgress(params: {
  actor: LabsActor;
  labSlug: string;
}): Promise<LabAttemptProgressDto> {
  const { lab } = await getPublishedLabBySlug(params.labSlug);

  if (params.actor.mode === 'supabase') {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      throw new UnprocessableEntityError('Supabase environment is not configured.');
    }

    const { data: row, error } = await supabase
      .from('lab_attempts')
      .select('*')
      .eq('user_id', params.actor.ownerId)
      .eq('lab_id', lab.id)
      .maybeSingle();

    if (error) throw error;
    if (!row) {
      return {
        labId: lab.id,
        labSlug: lab.slug,
        labTitle: lab.title,
        totalSteps: lab.steps.length,
        status: 'not_started',
        currentStepNumber: 1,
        completedStepNumbers: [],
        checkedCleanupIds: [],
        startedAt: null,
        completedAt: null,
        lastViewedAt: null,
      };
    }

    if (row.user_id !== params.actor.ownerId) {
      throw new ForbiddenError('Cannot read another learner lab attempt.');
    }

    return {
      labId: lab.id,
      labSlug: lab.slug,
      labTitle: lab.title,
      totalSteps: lab.steps.length,
      status: row.status as LabAttemptStatus,
      currentStepNumber: row.current_step_number,
      completedStepNumbers: (row.completed_step_numbers as number[]) ?? [],
      checkedCleanupIds: (row.checked_cleanup_ids as string[]) ?? [],
      startedAt: row.started_at,
      completedAt: row.completed_at,
      lastViewedAt: row.last_viewed_at,
    };
  }

  const userStore = previewLabAttempts.get(params.actor.ownerId);
  const existing = userStore?.get(lab.slug);
  if (existing) return existing;

  return {
    labId: lab.id,
    labSlug: lab.slug,
    labTitle: lab.title,
    totalSteps: lab.steps.length,
    status: 'not_started',
    currentStepNumber: 1,
    completedStepNumbers: [],
    checkedCleanupIds: [],
    startedAt: null,
    completedAt: null,
    lastViewedAt: null,
  };
}

export async function updateLearnerLabProgress(params: {
  actor: LabsActor;
  labSlug: string;
  input: UpdateLabProgressInput;
}): Promise<LabAttemptProgressDto> {
  const { actor, labSlug, input } = params;
  const { lab } = await getPublishedLabBySlug(labSlug);

  if (
    input.currentStepNumber !== undefined &&
    input.currentStepNumber > lab.steps.length
  ) {
    throw new ValidationError(
      `Step number ${input.currentStepNumber} exceeds lab steps count (${lab.steps.length}).`,
    );
  }

  if (
    input.toggleStepNumber !== undefined &&
    input.toggleStepNumber > lab.steps.length
  ) {
    throw new ValidationError(
      `Step number ${input.toggleStepNumber} exceeds lab steps count (${lab.steps.length}).`,
    );
  }

  if (input.toggleCleanupId !== undefined) {
    const validCleanupIds = new Set(lab.cleanupChecklist.map((c) => c.id));
    if (!validCleanupIds.has(input.toggleCleanupId)) {
      throw new ValidationError(`Unknown cleanup checklist ID: ${input.toggleCleanupId}`);
    }
  }

  const current = await getLearnerSingleLabProgress({ actor, labSlug });
  const nowIso = new Date().toISOString();

  const completedStepsSet = new Set(current.completedStepNumbers);
  if (input.toggleStepNumber !== undefined) {
    const shouldComplete =
      input.stepCompleted !== undefined
        ? input.stepCompleted
        : !completedStepsSet.has(input.toggleStepNumber);
    if (shouldComplete) completedStepsSet.add(input.toggleStepNumber);
    else completedStepsSet.delete(input.toggleStepNumber);
  }

  const cleanupSet = new Set(current.checkedCleanupIds);
  if (input.toggleCleanupId !== undefined) {
    const shouldCheck =
      input.cleanupChecked !== undefined
        ? input.cleanupChecked
        : !cleanupSet.has(input.toggleCleanupId);
    if (shouldCheck) cleanupSet.add(input.toggleCleanupId);
    else cleanupSet.delete(input.toggleCleanupId);
  }

  const nextCompletedSteps = Array.from(completedStepsSet).sort((a, b) => a - b);
  const nextCleanupIds = Array.from(cleanupSet);
  const nextCurrentStep = input.currentStepNumber ?? current.currentStepNumber;

  let nextStatus: LabAttemptStatus = current.status;
  if (input.markLabCompleted === true) {
    // Require critical cleanup items to be acknowledged before marking a lab completed
    const missingCritical = lab.cleanupChecklist
      .filter((c) => c.isCritical)
      .some((c) => !cleanupSet.has(c.id));
    if (missingCritical) {
      throw new UnprocessableEntityError(
        'Please confirm all critical cleanup checklist items before completing this lab.',
      );
    }
    nextStatus = 'completed';
  } else if (input.markLabCompleted === false) {
    nextStatus = 'in_progress';
  } else if (nextStatus === 'not_started') {
    nextStatus = 'in_progress';
  }

  const updated: LabAttemptProgressDto = {
    labId: lab.id,
    labSlug: lab.slug,
    labTitle: lab.title,
    totalSteps: lab.steps.length,
    status: nextStatus,
    currentStepNumber: nextCurrentStep,
    completedStepNumbers: nextCompletedSteps,
    checkedCleanupIds: nextCleanupIds,
    startedAt: current.startedAt ?? nowIso,
    completedAt:
      nextStatus === 'completed' ? (current.completedAt ?? nowIso) : null,
    lastViewedAt: nowIso,
  };

  if (actor.mode === 'supabase') {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      throw new UnprocessableEntityError('Supabase environment is not configured.');
    }

    const { error } = await supabase.from('lab_attempts').upsert(
      {
        user_id: actor.ownerId,
        lab_id: lab.id,
        status: updated.status,
        current_step_number: updated.currentStepNumber,
        completed_step_numbers: updated.completedStepNumbers,
        checked_cleanup_ids: updated.checkedCleanupIds,
        started_at: updated.startedAt,
        completed_at: updated.completedAt,
        last_viewed_at: updated.lastViewedAt,
      },
      { onConflict: 'user_id,lab_id' },
    );

    if (error) throw error;
    return updated;
  }

  let userStore = previewLabAttempts.get(actor.ownerId);
  if (!userStore) {
    userStore = new Map();
    previewLabAttempts.set(actor.ownerId, userStore);
  }
  userStore.set(lab.slug, updated);
  return updated;
}
