import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { studioConceptUpdateSchema } from '@/lib/validation/admin.schemas';
import {
  deleteStudioConcept,
  getStudioConcept,
  updateStudioConcept,
} from '@/modules/content-admin/studio.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ conceptId: string }> },
) {
  const requestId = createRequestId();
  try {
    await requireRole(ADMIN_ONLY_ROLES);
    const { conceptId } = await context.params;
    const concept = await getStudioConcept(conceptId);
    return apiSuccess({ concept }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ conceptId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { conceptId } = await context.params;
    const body = studioConceptUpdateSchema.parse(await request.json());
    const concept = await updateStudioConcept(actor.userId, conceptId, body);
    return apiSuccess({ concept }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ conceptId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { conceptId } = await context.params;
    const deleted = await deleteStudioConcept(actor.userId, conceptId);
    return apiSuccess(deleted, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
