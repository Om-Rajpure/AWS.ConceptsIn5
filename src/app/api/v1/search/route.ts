import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { enforceRateLimit, getClientIpKey } from '@/lib/security/rate-limit';
import { searchPublishedContent } from '@/modules/learning/learning.service';
import { z } from 'zod';

const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(120),
  types: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    enforceRateLimit({
      namespace: 'search-public',
      key: getClientIpKey(request),
      limit: 30,
      windowMs: 60_000,
    });
    const sp = request.nextUrl.searchParams;
    const query = searchQuerySchema.parse({
      q: sp.get('q') ?? '',
      types: sp.get('types') ?? undefined,
      limit: sp.get('limit') ?? undefined,
    });

    const allowedTypes = query.types
      ? query.types
          .split(',')
          .map((s) => s.trim())
          .filter((s): s is 'concept' | 'topic' | 'path' =>
            s === 'concept' || s === 'topic' || s === 'path',
          )
      : (['concept', 'topic', 'path'] as const);

    const items = await searchPublishedContent({
      q: query.q,
      types: [...allowedTypes],
      limit: query.limit,
    });

    return apiSuccess({ items }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
