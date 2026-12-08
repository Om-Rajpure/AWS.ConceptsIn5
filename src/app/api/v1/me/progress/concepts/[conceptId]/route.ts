import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/require-user';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { upsertConceptProgressSchema } from '@/lib/validation/learner.schemas';
import { upsertConceptProgress } from '@/modules/progress/progress.service';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ conceptId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireUser();
    enforceRateLimit({
      namespace: 'me-progress-put',
      key: actor.userId,
      limit: 60,
      windowMs: 60_000,
    });
    const { conceptId } = await context.params;
    const validConceptId = uuidSchema.parse(conceptId);
    const body = upsertConceptProgressSchema.parse(await request.json());
    const result = await upsertConceptProgress(actor.userId, validConceptId, body);
    return apiPrivateSuccess(result, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
