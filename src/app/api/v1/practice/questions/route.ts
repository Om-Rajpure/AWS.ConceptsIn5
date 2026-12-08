import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { getSafeQuestionSummaryForBookmark } from '@/modules/practice/practice.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const rawIds = request.nextUrl.searchParams.get('ids') ?? '';
    const parsedIds = rawIds
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 50)
      .map((id) => uuidSchema.parse(id));

    const items = parsedIds
      .map((id) => getSafeQuestionSummaryForBookmark(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    return apiSuccess({ items }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
