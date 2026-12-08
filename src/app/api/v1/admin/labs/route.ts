import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { studioLabCreateSchema } from '@/lib/validation/admin.schemas';
import {
  createStudioLab,
  listStudioLabs,
} from '@/modules/content-admin/studio.service';

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireRole(ADMIN_ONLY_ROLES);
    const items = await listStudioLabs();
    return apiSuccess({ items }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const body = studioLabCreateSchema.parse(await request.json());
    const lab = await createStudioLab(actor.userId, body);
    return apiSuccess({ lab }, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
