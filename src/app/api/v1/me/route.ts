import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/require-user';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { updateMeProfileSchema } from '@/lib/validation/learner.schemas';
import { getMeProfile, updateMeProfile } from '@/modules/identity/identity.service';

export async function GET() {
  const requestId = createRequestId();
  try {
    const actor = await requireUser();
    const profile = await getMeProfile(actor);
    return apiPrivateSuccess(profile, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function PATCH(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireUser();
    enforceRateLimit({
      namespace: 'me-profile-patch',
      key: actor.userId,
      limit: 20,
      windowMs: 60_000,
    });
    const body = updateMeProfileSchema.parse(await request.json());
    const updated = await updateMeProfile(actor, body);
    return apiPrivateSuccess(updated, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
