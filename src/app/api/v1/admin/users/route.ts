import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { uuidSchema } from '@/lib/validation/common.schemas';
import { adminUserUpdateSchema } from '@/lib/validation/admin.schemas';
import { listStudioUsers, updateStudioUser } from '@/modules/content-admin/studio.service';
import { z } from 'zod';

const patchUserBodySchema = adminUserUpdateSchema.and(
  z.object({ targetUserId: uuidSchema }),
);

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireRole(ADMIN_ONLY_ROLES);
    const result = await listStudioUsers();
    return apiSuccess(result, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function PATCH(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const body = patchUserBodySchema.parse(await request.json());
    const user = await updateStudioUser(actor.userId, body.targetUserId, {
      role: body.role,
      accountStatus: body.accountStatus,
      reason: body.reason,
    });
    return apiSuccess({ user }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
