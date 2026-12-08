import { type NextRequest } from 'next/server';
import { apiSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError, ValidationError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/require-user';
import { ADMIN_ONLY_ROLES } from '@/lib/auth/roles';
import { TAXONOMY_KINDS, updateTaxonomySchema } from '@/lib/validation/admin.schemas';
import {
  deleteStudioTaxonomyItem,
  updateStudioTaxonomyItem,
} from '@/modules/content-admin/studio.service';

function parseKind(raw: string): 'path' | 'domain' | 'topic' {
  if (!(TAXONOMY_KINDS as readonly string[]).includes(raw)) {
    throw new ValidationError('Invalid taxonomy kind. Must be path, domain, or topic.');
  }
  return raw as 'path' | 'domain' | 'topic';
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ kind: string; itemId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { kind, itemId } = await context.params;
    const parsedKind = parseKind(kind);
    const body = updateTaxonomySchema.parse(await request.json());
    const updated = await updateStudioTaxonomyItem(actor.userId, parsedKind, itemId, body);
    return apiSuccess({ item: updated }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ kind: string; itemId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await requireRole(ADMIN_ONLY_ROLES);
    const { kind, itemId } = await context.params;
    const parsedKind = parseKind(kind);
    const result = await deleteStudioTaxonomyItem(actor.userId, parsedKind, itemId);
    return apiSuccess(result, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
