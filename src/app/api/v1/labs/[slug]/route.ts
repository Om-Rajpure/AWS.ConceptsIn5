import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { slugSchema } from '@/lib/validation/common.schemas';
import { getPublishedLabBySlug } from '@/modules/labs/labs.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const requestId = createRequestId();
  try {
    const { slug } = await context.params;
    const validSlug = slugSchema.parse(slug);
    const data = await getPublishedLabBySlug(validSlug);
    return apiSuccess(data, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
