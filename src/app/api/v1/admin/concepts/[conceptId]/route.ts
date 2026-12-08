import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { updateConceptSchema } from '@/lib/validation/content.schemas';
import {
  getConceptEditorialDetail,
  updateConceptMetadata,
} from '@/modules/content-admin/content.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ conceptId: string }> },
) {
  const requestId = createRequestId();
  try {
    await requireRole(EDITOR_PLUS_ROLES);
    const { conceptId } = await context.params;
    const validId = uuidSchema.parse(conceptId);
    const detail = await getConceptEditorialDetail(validId);
    return apiSuccess(detail, 200, undefined, requestId);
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
    const actor = await requireRole(EDITOR_PLUS_ROLES);
    const { conceptId } = await context.params;
    const validId = uuidSchema.parse(conceptId);
    const body = updateConceptSchema.parse(await request.json());
    const updated = await updateConceptMetadata(actor.userId, validId, body);
    return apiSuccess(updated, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
