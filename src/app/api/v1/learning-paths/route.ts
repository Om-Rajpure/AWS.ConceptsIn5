import { type NextRequest } from 'next/server';
import { createRequestId, apiSuccess } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { listPublishedLearningPaths } from '@/modules/learning/learning.service';
import { z } from 'zod';

const querySchema = z.object({
  search: z.string().trim().max(120).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const sp = request.nextUrl.searchParams;
    const query = querySchema.parse({
      search: sp.get('search') ?? undefined,
      level: sp.get('level') ?? undefined,
      cursor: sp.get('cursor') ?? undefined,
      limit: sp.get('limit') ?? undefined,
    });

    const result = await listPublishedLearningPaths(query);
    return apiSuccess({ items: result.items }, 200, result.pagination, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
