import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { PUBLISHER_PLUS_ROLES } from '@/lib/auth/roles';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { publishQuestionVersion } from '@/modules/content-admin/question.service';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ versionId: string }> },
) {
  const requestId = createRequestId();
  try {
    // Strictly requires publisher or admin; editors are blocked with 403 FORBIDDEN
    const actor = await requireRole(PUBLISHER_PLUS_ROLES);
    const { versionId } = await context.params;
    const validId = uuidSchema.parse(versionId);
    const idempotencyKey = request.headers.get('idempotency-key');
    const result = await publishQuestionVersion(actor.userId, validId, idempotencyKey);
    return apiSuccess(
      result.body,
      result.status,
      result.replayed ? { idempotentReplay: true } : undefined,
      requestId,
    );
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
