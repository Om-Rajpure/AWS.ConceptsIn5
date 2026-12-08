import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { getLearnerPracticeAnalytics } from '@/modules/practice/practice.service';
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
