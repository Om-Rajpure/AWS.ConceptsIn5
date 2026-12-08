import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { assetIdParamSchema, updateAssetMetadataSchema } from '@/lib/validation/asset.schemas';
import { updateAssetMetadata } from '@/modules/assets/assets.service';
import { deleteStudioAsset } from '@/modules/content-admin/studio.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ assetId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { assetId } = await context.params;
    const validId = assetIdParamSchema.parse(assetId);
    const body = updateAssetMetadataSchema.parse(await request.json());
    const updated = await updateAssetMetadata(actor.userId, validId, body);
    return apiSuccess(updated, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ assetId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { assetId } = await context.params;
    const result = await deleteStudioAsset(actor.userId, assetId);
    return apiSuccess(result, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
