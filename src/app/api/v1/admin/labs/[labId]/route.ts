import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { studioLabUpdateSchema } from '@/lib/validation/admin.schemas';
import {
  deleteStudioLab,
  updateStudioLab,
} from '@/modules/content-admin/studio.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ labId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { labId } = await context.params;
    const body = studioLabUpdateSchema.parse(await request.json());
    const lab = await updateStudioLab(actor.userId, labId, body);
    return apiSuccess({ lab }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ labId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { labId } = await context.params;
    const deleted = await deleteStudioLab(actor.userId, labId);
    return apiSuccess(deleted, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
