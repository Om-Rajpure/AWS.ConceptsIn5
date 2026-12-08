import crypto from 'crypto';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { recordAuditEvent } from '@/lib/audit/audit.service';
import { clampPageSize, decodeCursor, encodeCursor } from '@/lib/api/pagination';
import { ConflictError, NotFoundError } from '@/lib/api/errors';
import type {
  assetQuerySchema,
  completeAssetUploadSchema,
  updateAssetMetadataSchema,
  uploadUrlRequestSchema,
} from '@/lib/validation/asset.schemas';
import type { z } from 'zod';

type UploadUrlRequest = z.infer<typeof uploadUrlRequestSchema>;
type CompleteAssetUpload = z.infer<typeof completeAssetUploadSchema>;
type UpdateAssetMetadata = z.infer<typeof updateAssetMetadataSchema>;
type AssetQuery = z.infer<typeof assetQuerySchema>;

export async function createSignedAssetUploadUrl(actorId: string, input: UploadUrlRequest) {
  const admin = createSupabaseAdminClient();
  const ext = input.originalFilename.split('.').pop()?.toLowerCase() ?? 'bin';
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const objectPath = `${year}/${month}/${crypto.randomUUID()}.${ext}`;

  const { data, error } = await admin.storage
    .from(input.bucketName)
    .createSignedUploadUrl(objectPath);

  if (error) throw error;

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'asset.upload_url_issued',
    entityType: 'media_asset',
    metadata: { bucketName: input.bucketName, assetType: input.assetType },
  });

  return {
    bucketName: input.bucketName,
    objectPath,
    signedUrl: data.signedUrl,
    token: data.token,
  };
}

export async function completeAssetUpload(actorId: string, input: CompleteAssetUpload) {
  const admin = createSupabaseAdminClient();
  const visibility = input.bucketName === 'public-learning-assets' ? 'public' : 'private';

  const { data: asset, error } = await admin
    .from('media_assets')
    .insert({
      uploaded_by: actorId,
      bucket_name: input.bucketName,
      object_path: input.objectPath,
      asset_type: input.assetType,
      mime_type: input.mimeType,
      file_size_bytes: input.fileSizeBytes,
      original_filename: input.originalFilename,
      alt_text: input.altText ?? null,
      visibility,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new ConflictError('Asset with this object path is already registered.');
    }
    throw error;
  }

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'asset.registered',
    entityType: 'media_asset',
    entityId: asset.id,
    metadata: { bucketName: input.bucketName, visibility },
  });

  return asset;
}

export async function listAssets(query: AssetQuery) {
  const admin = createSupabaseAdminClient();
  const limit = clampPageSize(query.limit, 20, 100);
  const cursor = decodeCursor(query.cursor);

  let req = admin
    .from('media_assets')
    .select('id, bucket_name, object_path, asset_type, mime_type, file_size_bytes, original_filename, alt_text, visibility, created_at')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit + 1);

  if (query.bucketName) {
    req = req.eq('bucket_name', query.bucketName);
  }
  if (cursor) {
    req = req.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await req;
  if (error) throw error;

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];

  return {
    items,
    pagination: {
      nextCursor: hasMore && last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
      hasMore,
    },
  };
}

export async function updateAssetMetadata(
  actorId: string,
  assetId: string,
  input: UpdateAssetMetadata,
) {
  const admin = createSupabaseAdminClient();

  const { data: updated, error } = await admin
    .from('media_assets')
    .update({ alt_text: input.altText })
    .eq('id', assetId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  if (!updated) throw new NotFoundError('Media asset not found.');

  await recordAuditEvent(admin, {
    actorUserId: actorId,
    action: 'asset.metadata_updated',
    entityType: 'media_asset',
    entityId: assetId,
    metadata: { updatedFields: ['alt_text'] },
  });

  return updated;
}
