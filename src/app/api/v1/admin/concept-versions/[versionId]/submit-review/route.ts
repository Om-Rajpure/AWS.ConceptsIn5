import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { submitConceptVersionForReview } from '@/modules/content-admin/content.service';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ versionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(EDITOR_PLUS_ROLES);
    const { versionId } = await context.params;
    const validId = uuidSchema.parse(versionId);
    const updated = await submitConceptVersionForReview(actor.userId, validId);
    return apiSuccess(updated, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
