import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { createConceptSchema } from '@/lib/validation/content.schemas';
import { createConceptWithDraft } from '@/modules/content-admin/content.service';

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(EDITOR_PLUS_ROLES);
    const body = createConceptSchema.parse(await request.json());
    const created = await createConceptWithDraft(actor.userId, body);
    return apiSuccess(created, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
