import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { listLabsQuerySchema } from '@/lib/validation/lab.schemas';
import { listPublishedLabs } from '@/modules/labs/labs.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const sp = request.nextUrl.searchParams;
    const query = listLabsQuerySchema.parse({
      pathSlug: sp.get('pathSlug') ?? undefined,
      domainSlug: sp.get('domainSlug') ?? undefined,
      topicSlug: sp.get('topicSlug') ?? undefined,
      service: sp.get('service') ?? undefined,
      difficulty: sp.get('difficulty') ?? undefined,
      q: sp.get('q') ?? undefined,
    });

    const data = await listPublishedLabs(query);
    return apiSuccess(data, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
