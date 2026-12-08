import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { saveDraftSelectionSchema } from '@/lib/validation/practice.schemas';
import {
  getPracticeSessionState,
  saveDraftQuestionSelection,
} from '@/modules/practice/practice.service';
import { resolveActorForPracticeRequest } from '@/modules/practice/practice-route-helpers';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForPracticeRequest(request);
    const { sessionId } = await context.params;
    const validId = uuidSchema.parse(sessionId);

    const state = await getPracticeSessionState({ actor, sessionId: validId });
    return attachCookie(apiPrivateSuccess(state, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const { actor, attachCookie } = await resolveActorForPracticeRequest(request);
    const { sessionId } = await context.params;
    const validId = uuidSchema.parse(sessionId);
    const body = saveDraftSelectionSchema.parse(await request.json());

    const result = await saveDraftQuestionSelection({
      actor,
      sessionId: validId,
      input: body,
    });
    return attachCookie(apiPrivateSuccess(result, 200, undefined, requestId));
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
