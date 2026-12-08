import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { finalizePracticeSessionSchema } from '@/lib/validation/practice.schemas';
import { finalizePracticeSession } from '@/modules/practice/practice.service';
import { resolveActorForPracticeRequest } from '@/modules/practice/practice-route-helpers';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForPracticeRequest(request);
    enforceRateLimit({
      namespace: 'practice-submit-session',
      key: actor.ownerId,
      limit: 20,
      windowMs: 60_000,
    });

    const { sessionId } = await context.params;
    const validId = uuidSchema.parse(sessionId);
    const body = finalizePracticeSessionSchema.parse(await request.json());
    const idempotencyKey = request.headers.get('Idempotency-Key');

    const results = await finalizePracticeSession({
      actor,
      sessionId: validId,
      input: body,
      idempotencyKey,
    });
    return attachCookie(apiPrivateSuccess(results, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
