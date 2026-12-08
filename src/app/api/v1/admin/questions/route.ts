import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { createQuestionSchema } from '@/lib/validation/question.schemas';
import { createQuestionWithDraft } from '@/modules/content-admin/question.service';

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(EDITOR_PLUS_ROLES);
    const body = createQuestionSchema.parse(await request.json());
    const created = await createQuestionWithDraft(actor.userId, body);
    return apiSuccess(created, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
