import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { updateQuestionVersionSchema } from '@/lib/validation/question.schemas';
import { updateQuestionVersionDraft } from '@/modules/content-admin/question.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ versionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(EDITOR_PLUS_ROLES);
    const { versionId } = await context.params;
    const validId = uuidSchema.parse(versionId);
    const body = updateQuestionVersionSchema.parse(await request.json());
    const updated = await updateQuestionVersionDraft(actor.userId, validId, body);
    return apiSuccess(updated, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
