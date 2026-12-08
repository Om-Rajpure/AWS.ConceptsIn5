import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { assetQuerySchema } from '@/lib/validation/asset.schemas';
import { listAssets } from '@/modules/assets/assets.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireRole(EDITOR_PLUS_ROLES);
    const sp = request.nextUrl.searchParams;
    const query = assetQuerySchema.parse({
      bucketName: sp.get('bucketName') ?? undefined,
      cursor: sp.get('cursor') ?? undefined,
      limit: sp.get('limit') ?? undefined,
    });
    const result = await listAssets(query);
    return apiSuccess({ items: result.items }, 200, result.pagination, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
