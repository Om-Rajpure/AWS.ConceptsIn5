import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { PUBLISHER_PLUS_ROLES } from '@/lib/auth/roles';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { reviewDecisionSchema } from '@/lib/validation/content.schemas';
import { reviewConceptVersion } from '@/modules/content-admin/content.service';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ versionId: string }> },
) {
  const requestId = createRequestId();
  try {
    // Strictly requires publisher or admin; editors cannot self-approve
    const actor = await requireRole(PUBLISHER_PLUS_ROLES);
    const { versionId } = await context.params;
    const validId = uuidSchema.parse(versionId);
    const body = reviewDecisionSchema.parse(await request.json());
    const result = await reviewConceptVersion(actor.userId, validId, body);
    return apiSuccess(result, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
