import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { submitSingleResponseSchema } from '@/lib/validation/practice.schemas';
import { submitPracticeResponse } from '@/modules/practice/practice.service';
import { resolveActorForPracticeRequest } from '@/modules/practice/practice-route-helpers';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForPracticeRequest(request);
    enforceRateLimit({
      namespace: 'practice-submit-response',
      key: actor.ownerId,
      limit: 60,
      windowMs: 60_000,
    });

    const { sessionId } = await context.params;
    const validId = uuidSchema.parse(sessionId);
    const body = submitSingleResponseSchema.parse(await request.json());
    const idempotencyKey = request.headers.get('Idempotency-Key');

    const feedback = await submitPracticeResponse({
      actor,
      sessionId: validId,
      input: body,
      idempotencyKey,
    });
    return attachCookie(apiPrivateSuccess(feedback, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
