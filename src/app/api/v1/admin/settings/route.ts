import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { platformSettingsUpdateSchema } from '@/lib/validation/admin.schemas';
import {
  getStudioPlatformSettings,
  updateStudioPlatformSettings,
} from '@/modules/content-admin/studio.service';

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireRole(ADMIN_ONLY_ROLES);
    const result = await getStudioPlatformSettings();
    return apiSuccess(result, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function PATCH(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const body = platformSettingsUpdateSchema.parse(await request.json());
    const settings = await updateStudioPlatformSettings(actor.userId, body);
    return apiSuccess({ settings }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
