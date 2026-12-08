import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { createTaxonomySchema } from '@/lib/validation/admin.schemas';
import {
  createStudioTaxonomyItem,
  getStudioTaxonomy,
} from '@/modules/content-admin/studio.service';

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireRole(ADMIN_ONLY_ROLES);
    const data = await getStudioTaxonomy();
    return apiSuccess(data, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const body = createTaxonomySchema.parse(await request.json());
    const created = await createStudioTaxonomyItem(actor.userId, body);
    return apiSuccess({ item: created }, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
