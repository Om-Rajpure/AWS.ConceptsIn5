import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { getPracticeAvailability } from '@/modules/practice/practice.service';

export async function GET() {
  const requestId = createRequestId();
  try {
    const availability = await getPracticeAvailability();
    return apiSuccess(availability, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
