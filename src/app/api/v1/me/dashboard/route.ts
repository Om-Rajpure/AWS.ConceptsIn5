import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/require-user';
import { getLearnerDashboardSummary } from '@/modules/progress/progress.service';

export async function GET() {
  const requestId = createRequestId();
  try {
    const actor = await requireUser();
    const summary = await getLearnerDashboardSummary(actor.userId);
    return apiPrivateSuccess(summary, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
