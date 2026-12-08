import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { completeAssetUploadSchema } from '@/lib/validation/asset.schemas';
import { completeAssetUpload } from '@/modules/assets/assets.service';

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(EDITOR_PLUS_ROLES);
    const body = completeAssetUploadSchema.parse(await request.json());
    const asset = await completeAssetUpload(actor.userId, body);
    return apiSuccess(asset, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
