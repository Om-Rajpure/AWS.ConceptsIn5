import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { studioConceptCreateSchema } from '@/lib/validation/admin.schemas';
import {
  createStudioConcept,
  listStudioConcepts,
} from '@/modules/content-admin/studio.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireRole(ADMIN_ONLY_ROLES);
    const sp = request.nextUrl.searchParams;
    const items = await listStudioConcepts({
      search: sp.get('search') ?? undefined,
      status: sp.get('status') ?? undefined,
    });
    return apiSuccess({ items }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const body = studioConceptCreateSchema.parse(await request.json());
    const concept = await createStudioConcept(actor.userId, body);
    return apiSuccess({ concept }, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
