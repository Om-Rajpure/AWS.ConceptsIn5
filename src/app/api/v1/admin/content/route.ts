import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES } from '@/lib/auth/roles';
import { adminContentQuerySchema } from '@/lib/validation/content.schemas';
import { listAdminContent } from '@/modules/content-admin/content.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireRole(EDITOR_PLUS_ROLES);
    const sp = request.nextUrl.searchParams;
    const query = adminContentQuerySchema.parse({
      search: sp.get('search') ?? undefined,
      status: sp.get('status') ?? undefined,
      conceptType: sp.get('conceptType') ?? undefined,
      cursor: sp.get('cursor') ?? undefined,
      limit: sp.get('limit') ?? undefined,
    });

    const result = await listAdminContent(query);
    return apiSuccess({ items: result.items }, 200, result.pagination, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
