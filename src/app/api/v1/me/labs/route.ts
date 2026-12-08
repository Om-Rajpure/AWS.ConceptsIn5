import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import {
  listLearnerLabProgress,
  resolveActorForLabsRequest,
} from '@/modules/labs/labs.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForLabsRequest(request);
    const progress = await listLearnerLabProgress(actor);
    return attachCookie(apiPrivateSuccess(progress, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
