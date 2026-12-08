import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { learningModeSchema, slugSchema } from '@/lib/validation/common.schemas';
import { getPublishedConceptBySlug } from '@/modules/learning/learning.service';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const requestId = createRequestId();
  try {
    const { slug } = await context.params;
    const validSlug = slugSchema.parse(slug);
    const modeRaw = request.nextUrl.searchParams.get('mode') ?? 'understand';
    const mode = learningModeSchema.parse(modeRaw);

    const data = await getPublishedConceptBySlug(validSlug, mode);
    return apiSuccess(data, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
