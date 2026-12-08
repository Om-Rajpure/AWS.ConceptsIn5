import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/require-user';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { deleteLearnerBookmark } from '@/modules/bookmarks/bookmarks.service';

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ bookmarkId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireUser();
    enforceRateLimit({
      namespace: 'me-bookmarks-delete',
      key: actor.userId,
      limit: 30,
      windowMs: 60_000,
    });
    const { bookmarkId } = await context.params;
    const validId = uuidSchema.parse(bookmarkId);
    const removed = await deleteLearnerBookmark(actor.userId, validId);
    return apiPrivateSuccess(removed, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
