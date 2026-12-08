import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { createPracticeSessionSchema } from '@/lib/validation/practice.schemas';
import {
  createPracticeSession,
  getLearnerPracticeAnalytics,
} from '@/modules/practice/practice.service';
import { resolveActorForPracticeRequest } from '@/modules/practice/practice-route-helpers';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForPracticeRequest(request);
    const analytics = await getLearnerPracticeAnalytics(actor);
    return attachCookie(apiPrivateSuccess(analytics, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForPracticeRequest(request);
    enforceRateLimit({
      namespace: 'practice-create-session',
      key: actor.ownerId,
      limit: 10,
      windowMs: 60_000,
    });

    const body = createPracticeSessionSchema.parse(await request.json());
    const idempotencyKey = request.headers.get('Idempotency-Key');

    const session = await createPracticeSession({
      actor,
      input: body,
      idempotencyKey,
    });

    return attachCookie(apiPrivateSuccess(session, 201, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
