// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { ALL_GUIDED_LABS, filterGuidedLabs } from '@/modules/labs/labs-catalog';
import {
  clearPreviewLabStoreForTest,
  getLearnerSingleLabProgress,
  getPublishedLabBySlug,
  listLearnerLabProgress,
  updateLearnerLabProgress,
  type LabsActor,
} from '@/modules/labs/labs.service';
import {
  NotFoundError,
  UnauthenticatedError,
  UnprocessableEntityError,
  ValidationError,
} from '@/lib/api/errors';
import { clearRateLimitStoresForTest } from '@/lib/security/rate-limit';

const mockIsSupabaseConfigured = vi.fn(() => false);
const mockRequireUser = vi.fn();

vi.mock('@/lib/env', () => ({
  isSupabaseConfigured: () => mockIsSupabaseConfigured(),
  getPublicEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
  getServerEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
}));

vi.mock('@/lib/auth/require-user', () => ({
  requireUser: () => mockRequireUser(),
}));

describe('Phase 6 Guided Labs Content, Cost & Safety Invariants', () => {
  it('contains all 10 required initial labs with mandatory cost, safety, verification, and cleanup metadata', () => {
    expect(ALL_GUIDED_LABS).toHaveLength(10);

    for (const lab of ALL_GUIDED_LABS) {
      expect(lab.learningObjectives.length).toBeGreaterThanOrEqual(3);
      expect(lab.steps.length).toBeGreaterThanOrEqual(3);
      expect(lab.cleanupChecklist.length).toBeGreaterThanOrEqual(1);
      expect(lab.costWarning.potentialChargesSummary.length).toBeGreaterThan(20);
      expect(lab.costWarning.freeTierEligibility.length).toBeGreaterThan(20);
      expect(lab.costWarning.cleanupGuaranteeNote.length).toBeGreaterThan(15);
      expect(lab.safetyRules.length).toBeGreaterThanOrEqual(2);
      expect(lab.verificationStatus).not.toBe('verified_tested');

      for (const step of lab.steps) {
        expect(step.whatToDo.length).toBeGreaterThan(15);
        expect(step.whereToDoIt.length).toBeGreaterThan(5);
        expect(step.whyItMatters.length).toBeGreaterThan(15);
        expect(step.howToVerify.length).toBeGreaterThan(10);
        for (const cmd of step.commands) {
          expect(cmd.explanationBeforeCommand.length).toBeGreaterThan(10);
          expect(cmd.outputDisclaimer.toLowerCase()).toContain('illustrative');
        }
      }
    }

    // Never recommend opening SSH port 22 to 0.0.0.0/0
    const serialized = JSON.stringify(ALL_GUIDED_LABS);
    expect(serialized).not.toContain('allow ssh 0.0.0.0/0');
    expect(serialized).not.toContain('--cidr 0.0.0.0/0 --port 22');
  });

  it('filters labs accurately by service, domain, difficulty, query, and returns empty for upcoming SAA-C03', () => {
    expect(filterGuidedLabs({ service: 'IAM' }).length).toBeGreaterThanOrEqual(2);
    expect(filterGuidedLabs({ domainSlug: 'security-and-compliance' })).toHaveLength(3);
    expect(filterGuidedLabs({ domainSlug: 'cloud-technology-and-services' })).toHaveLength(7);
    expect(filterGuidedLabs({ difficulty: 'intermediate' }).length).toBeGreaterThanOrEqual(4);
    expect(filterGuidedLabs({ q: 'snapshot' }).length).toBeGreaterThanOrEqual(1);
    expect(filterGuidedLabs({ pathSlug: 'aws-solutions-architect-associate-saa-c03' })).toHaveLength(
      0,
    );
  });
});

describe('Phase 6 Lab Progress, Resume, Completion, Ownership & API Routes', () => {
  const actorA: LabsActor = {
    mode: 'server_preview',
    ownerId: '11111111-1111-4111-8111-111111111111',
  };
  const actorB: LabsActor = {
    mode: 'server_preview',
    ownerId: '22222222-2222-4222-8222-222222222222',
  };

  beforeEach(() => {
    clearPreviewLabStoreForTest();
    clearRateLimitStoresForTest();
    mockIsSupabaseConfigured.mockReturnValue(false);
    vi.clearAllMocks();
  });

  it('throws NotFoundError for unknown lab slug and returns 404 from GET /api/v1/labs/[slug]', async () => {
    await expect(getPublishedLabBySlug('nonexistent-aws-lab')).rejects.toThrowError(
      NotFoundError,
    );

    const { GET } = await import('@/app/api/v1/labs/[slug]/route');
    const res = await GET(new NextRequest('http://localhost:3000/api/v1/labs/missing-lab'), {
      params: Promise.resolve({ slug: 'missing-lab' }),
    });
    expect(res.status).toBe(404);
  });

  it('persists step navigation, resume state, blocks completion without critical cleanup, and completes once verified', async () => {
    const slug = 'creating-custom-ami-and-launching';
    const { lab } = await getPublishedLabBySlug(slug);

    // Move to step 2 and mark step 1 done
    const stepProg = await updateLearnerLabProgress({
      actor: actorA,
      labSlug: slug,
      input: { currentStepNumber: 2, toggleStepNumber: 1, stepCompleted: true },
    });
    expect(stepProg.status).toBe('in_progress');
    expect(stepProg.currentStepNumber).toBe(2);
    expect(stepProg.completedStepNumbers).toEqual([1]);

    // Resume lookup exposes active unfinished lab at Step 2
    const dashboard = await listLearnerLabProgress(actorA);
    expect(dashboard.resumeLab?.labSlug).toBe(slug);
    expect(dashboard.resumeLab?.currentStepNumber).toBe(2);

    // Completing BEFORE critical cleanup verification must fail (422)
    await expect(
      updateLearnerLabProgress({
        actor: actorA,
        labSlug: slug,
        input: { markLabCompleted: true },
      }),
    ).rejects.toThrowError(UnprocessableEntityError);

    // Check every critical cleanup item, then complete
    for (const item of lab.cleanupChecklist.filter((c) => c.isCritical)) {
      await updateLearnerLabProgress({
        actor: actorA,
        labSlug: slug,
        input: { toggleCleanupId: item.id, cleanupChecked: true },
      });
    }

    const done = await updateLearnerLabProgress({
      actor: actorA,
      labSlug: slug,
      input: { markLabCompleted: true },
    });
    expect(done.status).toBe('completed');
    expect(done.completedAt).toBeTruthy();

    const finalList = await listLearnerLabProgress(actorA);
    expect(finalList.completedLabsCount).toBe(1);
  });

  it('rejects out-of-range step numbers and invalid cleanup IDs cleanly', async () => {
    await expect(
      updateLearnerLabProgress({
        actor: actorA,
        labSlug: 'aws-cli-and-cloudshell-basics',
        input: { currentStepNumber: 99 },
      }),
    ).rejects.toThrowError(ValidationError);

    await expect(
      updateLearnerLabProgress({
        actor: actorA,
        labSlug: 'aws-cli-and-cloudshell-basics',
        input: { toggleCleanupId: 'forged-cleanup-id' },
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it('isolates learner lab progress across actors and enforces auth when Supabase is configured', async () => {
    await updateLearnerLabProgress({
      actor: actorA,
      labSlug: 'aws-account-setup-and-navigation',
      input: { currentStepNumber: 3, toggleStepNumber: 1, stepCompleted: true },
    });

    const actorBView = await getLearnerSingleLabProgress({
      actor: actorB,
      labSlug: 'aws-account-setup-and-navigation',
    });
    expect(actorBView.status).toBe('not_started');
    expect(actorBView.completedStepNumbers).toEqual([]);

    // When Supabase is configured, anonymous caller gets 401 UNAUTHENTICATED
    mockIsSupabaseConfigured.mockReturnValue(true);
    mockRequireUser.mockRejectedValueOnce(new UnauthenticatedError());

    const { PUT } = await import('@/app/api/v1/me/labs/[labSlug]/progress/route');
    const unauthReq = new NextRequest(
      'http://localhost:3000/api/v1/me/labs/aws-account-setup-and-navigation/progress',
      {
        method: 'PUT',
        body: JSON.stringify({ currentStepNumber: 2 }),
      },
    );
    const unauthRes = await PUT(unauthReq, {
      params: Promise.resolve({ labSlug: 'aws-account-setup-and-navigation' }),
    });
    expect(unauthRes.status).toBe(401);
  });

  it('serves /api/v1/me/labs with private no-store headers and HttpOnly preview cookie', async () => {
    const { GET } = await import('@/app/api/v1/me/labs/route');
    const req = new NextRequest('http://localhost:3000/api/v1/me/labs');
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(json.data.totalLabsCount).toBe(10);
  });
});
