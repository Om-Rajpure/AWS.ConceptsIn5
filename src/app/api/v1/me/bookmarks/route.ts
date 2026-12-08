import { type NextRequest } from 'next/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/require-user';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { paginationQuerySchema } from '@/lib/validation/common.schemas';
import { createBookmarkSchema } from '@/lib/validation/learner.schemas';
import {
  createLearnerBookmark,
  listLearnerBookmarks,
} from '@/modules/bookmarks/bookmarks.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireUser();
    const sp = request.nextUrl.searchParams;
    const query = paginationQuerySchema.parse({
      cursor: sp.get('cursor') ?? undefined,
      limit: sp.get('limit') ?? undefined,
    });
    const list = await listLearnerBookmarks(actor.userId, query);
    return apiPrivateSuccess(list, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireUser();
    enforceRateLimit({
      namespace: 'me-bookmarks-post',
      key: actor.userId,
      limit: 30,
      windowMs: 60_000,
    });
    const body = createBookmarkSchema.parse(await request.json());
    const created = await createLearnerBookmark(actor.userId, body);
    return apiPrivateSuccess(created, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
