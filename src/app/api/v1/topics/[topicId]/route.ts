import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { getPublishedTopicDetail } from '@/modules/learning/learning.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ topicId: string }> },
) {
  const requestId = createRequestId();
  try {
    const { topicId } = await context.params;
    const data = await getPublishedTopicDetail(topicId);
    return apiSuccess(data, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
