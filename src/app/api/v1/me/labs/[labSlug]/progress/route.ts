import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { slugSchema } from '@/lib/validation/common.schemas';
import { updateLabProgressSchema } from '@/lib/validation/lab.schemas';
import {
  getLearnerSingleLabProgress,
  resolveActorForLabsRequest,
  updateLearnerLabProgress,
} from '@/modules/labs/labs.service';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ labSlug: string }> },
) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForLabsRequest(request);
    const { labSlug } = await context.params;
    const validSlug = slugSchema.parse(labSlug);
    const progress = await getLearnerSingleLabProgress({ actor, labSlug: validSlug });
    return attachCookie(apiPrivateSuccess(progress, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ labSlug: string }> },
) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForLabsRequest(request);
    enforceRateLimit({
      namespace: 'lab-progress-put',
      key: actor.ownerId,
      limit: 60,
      windowMs: 60_000,
    });

    const { labSlug } = await context.params;
    const validSlug = slugSchema.parse(labSlug);
    const body = updateLabProgressSchema.parse(await request.json());

    const updated = await updateLearnerLabProgress({
      actor,
      labSlug: validSlug,
      input: body,
    });
    return attachCookie(apiPrivateSuccess(updated, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
