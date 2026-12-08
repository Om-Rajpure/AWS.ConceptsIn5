import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { studioQuestionCreateSchema } from '@/lib/validation/admin.schemas';
import {
  createStudioQuestion,
  listStudioQuestions,
} from '@/modules/content-admin/studio.service';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireRole(ADMIN_ONLY_ROLES);
    const sp = request.nextUrl.searchParams;
    const items = await listStudioQuestions({
      search: sp.get('search') ?? undefined,
      status: sp.get('status') ?? undefined,
      domainSlug: sp.get('domainSlug') ?? undefined,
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
    const body = studioQuestionCreateSchema.parse(await request.json());
    const question = await createStudioQuestion(actor.userId, body);
    return apiSuccess({ question }, 201, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
