import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NotFoundError, UnprocessableEntityError } from '@/lib/api/errors';
import type { AuthenticatedContext } from '@/lib/auth/require-user';
import type { updateMeProfileSchema } from '@/lib/validation/learner.schemas';
import type { z } from 'zod';

type UpdateMeProfileInput = z.infer<typeof updateMeProfileSchema>;

export async function getMeProfile(ctx: AuthenticatedContext) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_asset_id, created_at, updated_at')
    .eq('id', ctx.userId)
    .maybeSingle();

  if (error) throw error;

  return {
    id: ctx.userId,
    email: ctx.email,
    displayName: profile?.display_name ?? null,
    avatarAssetId: profile?.avatar_asset_id ?? null,
    roles: ctx.roles,
    createdAt: profile?.created_at ?? null,
    updatedAt: profile?.updated_at ?? null,
  };
}

export async function updateMeProfile(
  ctx: AuthenticatedContext,
  input: UpdateMeProfileInput,
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new UnprocessableEntityError('Supabase environment is not configured.');
  }

  if (input.avatarAssetId) {
    const { data: asset, error: assetErr } = await supabase
      .from('media_assets')
      .select('id, visibility, asset_type')
      .eq('id', input.avatarAssetId)
      .maybeSingle();

    if (assetErr) throw assetErr;
    if (!asset || asset.visibility !== 'public' || asset.asset_type !== 'image') {
      throw new NotFoundError('Approved public image asset not found.');
    }
  }

  const patch: Record<string, unknown> = {};
  if (input.displayName !== undefined) patch.display_name = input.displayName;
  if (input.avatarAssetId !== undefined) patch.avatar_asset_id = input.avatarAssetId;

  if (Object.keys(patch).length === 0) {
    return getMeProfile(ctx);
  }

  const { data: updated, error: updErr } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', ctx.userId)
    .select('id, display_name, avatar_asset_id, created_at, updated_at')
    .single();

  if (updErr) throw updErr;

  return {
    id: ctx.userId,
    email: ctx.email,
    displayName: updated.display_name,
    avatarAssetId: updated.avatar_asset_id,
    roles: ctx.roles,
    createdAt: updated.created_at,
    updatedAt: updated.updated_at,
  };
}
