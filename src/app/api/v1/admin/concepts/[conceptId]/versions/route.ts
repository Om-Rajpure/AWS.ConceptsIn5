import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { createConceptVersionSchema } from '@/lib/validation/content.schemas';
import { createNewConceptDraftVersion } from '@/modules/content-admin/content.service';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ conceptId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(EDITOR_PLUS_ROLES);
    const { conceptId } = await context.params;
    const validId = uuidSchema.parse(conceptId);
    const rawBody = await request.json().catch(() => ({}));
    const body = createConceptVersionSchema.parse(rawBody);
    const created = await createNewConceptDraftVersion(actor.userId, validId, body);
    return apiSuccess(created, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
