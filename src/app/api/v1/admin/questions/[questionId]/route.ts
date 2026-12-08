import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { studioQuestionUpdateSchema } from '@/lib/validation/admin.schemas';
import {
  deleteStudioQuestion,
  updateStudioQuestion,
} from '@/modules/content-admin/studio.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ questionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { questionId } = await context.params;
    const body = studioQuestionUpdateSchema.parse(await request.json());
    const question = await updateStudioQuestion(actor.userId, questionId, body);
    return apiSuccess({ question }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ questionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { questionId } = await context.params;
    const result = await deleteStudioQuestion(actor.userId, questionId);
    return apiSuccess(result, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
