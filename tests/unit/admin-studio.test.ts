// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { ForbiddenError } from '@/lib/api/errors';
import {
  getStudioPreviewState,
  resetStudioPreviewStateForTests,
} from '@/modules/content-admin/studio-preview-store';

const mockRequireRole = vi.fn();

vi.mock('@/lib/auth/require-user', () => ({
  requireRole: (...args: unknown[]) => mockRequireRole(...args),
  getOptionalUser: vi.fn(),
  requireUser: vi.fn(),
}));

const ADMIN_ACTOR = {
  userId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  email: 'admin@conceptsin5.local',
  roles: ['admin' as const],
};

const USER_FORBIDDEN = new ForbiddenError('Insufficient permissions for this operation.');

describe('Phase 7 Admin Studio API & Workflow Guarantees', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetStudioPreviewStateForTests();
  });

  it('denies normal user access (403 FORBIDDEN) across all Admin Studio routes', async () => {
    mockRequireRole.mockRejectedValue(USER_FORBIDDEN);

    const overviewGet = (await import('@/app/api/v1/admin/overview/route')).GET;
    const taxonomyGet = (await import('@/app/api/v1/admin/taxonomy/route')).GET;
    const conceptsGet = (await import('@/app/api/v1/admin/studio/concepts/route')).GET;
    const questionsGet = (await import('@/app/api/v1/admin/questions/route')).GET;
    const labsGet = (await import('@/app/api/v1/admin/labs/route')).GET;
    const assetsGet = (await import('@/app/api/v1/admin/assets/route')).GET;
    const usersGet = (await import('@/app/api/v1/admin/users/route')).GET;
    const settingsGet = (await import('@/app/api/v1/admin/settings/route')).GET;

    const responses = await Promise.all([
      overviewGet(),
      taxonomyGet(),
      conceptsGet(new NextRequest('http://localhost:3000/api/v1/admin/studio/concepts')),
      questionsGet(new NextRequest('http://localhost:3000/api/v1/admin/questions')),
      labsGet(),
      assetsGet(),
      usersGet(),
      settingsGet(),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.error.code).toBe('FORBIDDEN');
    }
    expect(mockRequireRole).toHaveBeenCalledWith(['admin']);
  });

  it('supports taxonomy CRUD with publish/unpublish and parent-child deletion protection', async () => {
    mockRequireRole.mockResolvedValue(ADMIN_ACTOR);

    const { GET: getTaxonomy, POST: createTaxonomy } = await import(
      '@/app/api/v1/admin/taxonomy/route'
    );
    const { PATCH: patchTaxonomy, DELETE: deleteTaxonomy } = await import(
      '@/app/api/v1/admin/taxonomy/[kind]/[itemId]/route'
    );

    const initialRes = await getTaxonomy();
    const initialJson = await initialRes.json();
    expect(initialRes.status).toBe(200);
    expect(initialJson.data.paths.length).toBeGreaterThanOrEqual(1);
    const firstDomainId = initialJson.data.domains[0].id;

    // Create a topic under first domain
    const createRes = await createTaxonomy(
      new NextRequest('http://localhost:3000/api/v1/admin/taxonomy', {
        method: 'POST',
        body: JSON.stringify({
          kind: 'topic',
          domainId: firstDomainId,
          title: 'AWS Organizations & Control Tower',
          slug: 'aws-organizations-control-tower',
          description: 'Multi-account governance basics.',
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const createdTopicId = (await createRes.json()).data.item.id;

    // Publish topic
    const pubRes = await patchTaxonomy(
      new NextRequest(`http://localhost:3000/api/v1/admin/taxonomy/topic/${createdTopicId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'published' }),
      }),
      { params: Promise.resolve({ kind: 'topic', itemId: createdTopicId }) },
    );
    expect(pubRes.status).toBe(200);
    expect((await pubRes.json()).data.item.status).toBe('published');

    // Deleting a domain that still has topics must fail with 409 CONFLICT
    const blockedDelRes = await deleteTaxonomy(
      new NextRequest(`http://localhost:3000/api/v1/admin/taxonomy/domain/${firstDomainId}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ kind: 'domain', itemId: firstDomainId }) },
    );
    expect(blockedDelRes.status).toBe(409);

    // Deleting the leaf topic succeeds
    const delTopicRes = await deleteTaxonomy(
      new NextRequest(`http://localhost:3000/api/v1/admin/taxonomy/topic/${createdTopicId}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ kind: 'topic', itemId: createdTopicId }) },
    );
    expect(delTopicRes.status).toBe(200);
  });

  it('enforces concept workflow, immutable published versions, versioning, unpublish, and audit logs', async () => {
    mockRequireRole.mockResolvedValue(ADMIN_ACTOR);
    const { POST: createConcept } = await import('@/app/api/v1/admin/studio/concepts/route');
    const { PATCH: patchConcept, DELETE: deleteConcept } = await import(
      '@/app/api/v1/admin/studio/concepts/[conceptId]/route'
    );

    const createRes = await createConcept(
      new NextRequest('http://localhost:3000/api/v1/admin/studio/concepts', {
        method: 'POST',
        body: JSON.stringify({
          title: 'AWS Step Functions Preview',
          slug: 'aws-step-functions-preview',
          conceptType: 'service',
          category: 'Serverless',
          difficulty: 'beginner',
          shortDescription: 'Visual workflow orchestration for serverless services.',
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const conceptId = (await createRes.json()).data.concept.id;

    // Invalid jump draft -> published must fail (409)
    const jumpRes = await patchConcept(
      new NextRequest(`http://localhost:3000/api/v1/admin/studio/concepts/${conceptId}`, {
        method: 'PATCH',
        body: JSON.stringify({ workflowAction: 'publish' }),
      }),
      { params: Promise.resolve({ conceptId }) },
    );
    expect(jumpRes.status).toBe(409);

    // Walk valid workflow: submit_review -> approve -> publish
    for (const action of ['submit_review', 'approve', 'publish'] as const) {
      const r = await patchConcept(
        new NextRequest(`http://localhost:3000/api/v1/admin/studio/concepts/${conceptId}`, {
          method: 'PATCH',
          body: JSON.stringify({ workflowAction: action }),
        }),
        { params: Promise.resolve({ conceptId }) },
      );
      expect(r.status).toBe(200);
    }

    // Attempting to mutate understandIntro while latest version is published must return 409 CONFLICT
    const mutatePublishedRes = await patchConcept(
      new NextRequest(`http://localhost:3000/api/v1/admin/studio/concepts/${conceptId}`, {
        method: 'PATCH',
        body: JSON.stringify({ understandIntro: 'Tampering published snapshot' }),
      }),
      { params: Promise.resolve({ conceptId }) },
    );
    expect(mutatePublishedRes.status).toBe(409);

    // Creating a new draft version unlocks editing cleanly while keeping v1 immutable
    const newVerRes = await patchConcept(
      new NextRequest(`http://localhost:3000/api/v1/admin/studio/concepts/${conceptId}`, {
        method: 'PATCH',
        body: JSON.stringify({ workflowAction: 'create_new_version' }),
      }),
      { params: Promise.resolve({ conceptId }) },
    );
    expect(newVerRes.status).toBe(200);
    const newVerJson = await newVerRes.json();
    expect(newVerJson.data.concept.versions.length).toBe(2);
    expect(newVerJson.data.concept.versions[0].versionNumber).toBe(2);
    expect(newVerJson.data.concept.versions[1].status).toBe('published');

    // Unpublish moves concept back to draft
    const unpubRes = await patchConcept(
      new NextRequest(`http://localhost:3000/api/v1/admin/studio/concepts/${conceptId}`, {
        method: 'PATCH',
        body: JSON.stringify({ workflowAction: 'unpublish' }),
      }),
      { params: Promise.resolve({ conceptId }) },
    );
    expect(unpubRes.status).toBe(200);
    expect((await unpubRes.json()).data.concept.status).toBe('draft');

    // Verify audit trail recorded operations
    const auditActions = getStudioPreviewState().auditEvents.map((e) => e.action);
    expect(auditActions).toContain('concept.created');
    expect(auditActions).toContain('concept_version.published');
    expect(auditActions).toContain('concept.unpublished');

    // Clean delete
    const delRes = await deleteConcept(
      new NextRequest(`http://localhost:3000/api/v1/admin/studio/concepts/${conceptId}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ conceptId }) },
    );
    expect(delRes.status).toBe(200);
  });

  it('creates and publishes MCQ & MSQ questions and validates option invariants', async () => {
    mockRequireRole.mockResolvedValue(ADMIN_ACTOR);
    const { POST: createQuestion } = await import('@/app/api/v1/admin/questions/route');
    const { PATCH: patchQuestion } = await import(
      '@/app/api/v1/admin/questions/[questionId]/route'
    );

    // Invalid MCQ with 2 correct options should fail with 422
    const invalidRes = await createQuestion(
      new NextRequest('http://localhost:3000/api/v1/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          questionType: 'mcq_single',
          domainSlug: 'cloud-concepts',
          topicSlug: 'cloud-computing-foundations',
          stem: 'Invalid MCQ with multiple correct choices?',
          explanation: 'Test explanation text.',
          isOriginalPractice: true,
          options: [
            { optionKey: 'A', optionText: 'Opt A', isCorrect: true, sortOrder: 0 },
            { optionKey: 'B', optionText: 'Opt B', isCorrect: true, sortOrder: 1 },
          ],
        }),
      }),
    );
    expect(invalidRes.status).toBe(422);

    // Valid MSQ
    const msqRes = await createQuestion(
      new NextRequest('http://localhost:3000/api/v1/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          questionType: 'msq_multiple',
          domainSlug: 'security-and-compliance',
          topicSlug: 'iam-identity-and-access',
          stem: 'Which TWO practices harden AWS root user security?',
          explanation: 'Enable hardware/virtual MFA on root and avoid root access keys.',
          isOriginalPractice: true,
          options: [
            { optionKey: 'A', optionText: 'Enable MFA on root account', isCorrect: true, sortOrder: 0 },
            { optionKey: 'B', optionText: 'Delete root access keys', isCorrect: true, sortOrder: 1 },
            { optionKey: 'C', optionText: 'Share root login with developers', isCorrect: false, sortOrder: 2 },
          ],
        }),
      }),
    );
    expect(msqRes.status).toBe(201);
    const qId = (await msqRes.json()).data.question.questionId;

    const pubRes = await patchQuestion(
      new NextRequest(`http://localhost:3000/api/v1/admin/questions/${qId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'publish' }),
      }),
      { params: Promise.resolve({ questionId: qId }) },
    );
    expect(pubRes.status).toBe(200);
    expect((await pubRes.json()).data.question.status).toBe('published');
  });

  it('guards lab verification_status against auto verified_tested without confirmation', async () => {
    mockRequireRole.mockResolvedValue(ADMIN_ACTOR);
    const { POST: createLab } = await import('@/app/api/v1/admin/labs/route');
    const { PATCH: patchLab } = await import('@/app/api/v1/admin/labs/[labId]/route');

    const createRes = await createLab(
      new NextRequest('http://localhost:3000/api/v1/admin/labs', {
        method: 'POST',
        body: JSON.stringify({
          slug: 'admin-guardrail-test-lab',
          title: 'Admin Guardrail Test Lab',
          summary: 'Verifies manual AWS execution guardrail before verified_tested.',
          domainSlug: 'security-and-compliance',
          topicSlug: 'iam-identity-and-access',
          awsServices: ['IAM'],
          requiredResources: ['1 IAM Group'],
          costWarning: {
            hasPotentialCharges: false,
            potentialChargesSummary: 'IAM groups have no charge.',
            freeTierEligibility: 'Always free',
            regionConsiderations: 'Global IAM',
            durationAndDrivers: 'None',
            cleanupGuaranteeNote: 'Delete test group.',
          },
          safetyRules: ['Never use root credentials.'],
          learningObjectives: ['Create and remove a test IAM group.'],
          steps: [
            {
              id: 's1',
              stepNumber: 1,
              stepKey: 'create-group',
              title: 'Create IAM Group',
              whatToDo: 'Create ReadOnlyAnalysts group in IAM.',
              whereToDoIt: 'AWS IAM Console',
              whyItMatters: 'Groups simplify permission assignment.',
              howToVerify: 'Confirm group appears in IAM Groups table.',
              expectedOutcome: 'Group ARN is created.',
            },
          ],
          cleanupChecklist: [
            {
              id: 'c1',
              label: 'Delete ReadOnlyAnalysts group',
              verificationHint: 'Confirm group is removed.',
              isCritical: true,
            },
          ],
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const createdLab = (await createRes.json()).data.lab;
    expect(createdLab.verificationStatus).toBe('draft_pending_lab_test');

    // Trying to set verified_tested WITHOUT manualAwsExecutionConfirmed: true must return 422
    const rejectTestedRes = await patchLab(
      new NextRequest(`http://localhost:3000/api/v1/admin/labs/${createdLab.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus: 'verified_tested' }),
      }),
      { params: Promise.resolve({ labId: createdLab.id }) },
    );
    expect(rejectTestedRes.status).toBe(422);

    // Succeeds only when explicit manualAwsExecutionConfirmed: true is supplied
    const confirmTestedRes = await patchLab(
      new NextRequest(`http://localhost:3000/api/v1/admin/labs/${createdLab.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          verificationStatus: 'verified_tested',
          manualAwsExecutionConfirmed: true,
        }),
      }),
      { params: Promise.resolve({ labId: createdLab.id }) },
    );
    expect(confirmTestedRes.status).toBe(200);
    expect((await confirmTestedRes.json()).data.lab.verificationStatus).toBe('verified_tested');
  });

  it('requires anti-YouTube-screenshot attestation on assets, blocks admin self-demotion, and saves settings', async () => {
    mockRequireRole.mockResolvedValue(ADMIN_ACTOR);
    const { POST: postAsset } = await import('@/app/api/v1/admin/assets/route');
    const { PATCH: patchUser } = await import('@/app/api/v1/admin/users/route');
    const { PATCH: patchSettings, GET: getSettings } = await import(
      '@/app/api/v1/admin/settings/route'
    );

    // Missing YouTube compliance attestation -> 400 VALIDATION_ERROR
    const unattestedRes = await postAsset(
      new NextRequest('http://localhost:3000/api/v1/admin/assets', {
        method: 'POST',
        body: JSON.stringify({
          bucketName: 'public-learning-assets',
          assetType: 'diagram',
          mimeType: 'image/png',
          fileSizeBytes: 12000,
          originalFilename: 'vpc-diagram.png',
          altText: 'Original VPC diagram',
          noYoutubeScreenshotsAttested: false,
        }),
      }),
    );
    expect(unattestedRes.status).toBe(400);

    // Valid attested asset
    const attestedRes = await postAsset(
      new NextRequest('http://localhost:3000/api/v1/admin/assets', {
        method: 'POST',
        body: JSON.stringify({
          bucketName: 'public-learning-assets',
          assetType: 'diagram',
          mimeType: 'image/png',
          fileSizeBytes: 12000,
          originalFilename: 'vpc-diagram.png',
          altText: 'Original VPC diagram',
          noYoutubeScreenshotsAttested: true,
        }),
      }),
    );
    expect(attestedRes.status).toBe(201);

    // Admin self-demotion / self-suspension blocked with 409
    const selfDemoteRes = await patchUser(
      new NextRequest('http://localhost:3000/api/v1/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({
          targetUserId: ADMIN_ACTOR.userId,
          role: 'user',
        }),
      }),
    );
    expect(selfDemoteRes.status).toBe(409);

    // Promoting/suspending another user updates role cleanly
    const otherUserId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    getStudioPreviewState().users.push({
      userId: otherUserId,
      email: 'student@example.com',
      displayName: 'Student',
      role: 'user',
      accountStatus: 'active',
      createdAt: new Date().toISOString(),
    });
    const promoteRes = await patchUser(
      new NextRequest('http://localhost:3000/api/v1/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({
          targetUserId: otherUserId,
          role: 'admin',
          accountStatus: 'suspended',
        }),
      }),
    );
    expect(promoteRes.status).toBe(200);
    const updatedUser = (await promoteRes.json()).data.user;
    expect(updatedUser.role).toBe('admin');
    expect(updatedUser.accountStatus).toBe('suspended');

    // Update platform settings
    const saveSettingsRes = await patchSettings(
      new NextRequest('http://localhost:3000/api/v1/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ default_practice_question_count: 15 }),
      }),
    );
    expect(saveSettingsRes.status).toBe(200);

    const readSettingsRes = await getSettings();
    expect((await readSettingsRes.json()).data.settings.default_practice_question_count).toBe(15);
  });
});
