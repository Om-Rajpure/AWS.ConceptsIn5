import type { NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { slugSchema } from '@/lib/validation/common.schemas';
import { getPublishedPathBySlug } from '@/modules/learning/learning.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const requestId = createRequestId();
  try {
    const { slug } = await context.params;
    const validSlug = slugSchema.parse(slug);
    const data = await getPublishedPathBySlug(validSlug);
    return apiSuccess(data, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
