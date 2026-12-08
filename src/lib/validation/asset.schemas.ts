import { z } from 'zod';
import { safePlainTextSchema, uuidSchema } from './common.schemas';

export const ALLOWED_BUCKETS = [
  'public-learning-assets',
  'private-source-material',
] as const;

export type AllowedBucket = (typeof ALLOWED_BUCKETS)[number];

export const PUBLIC_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const PRIVATE_SOURCE_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const ALLOWED_EXTENSIONS_BY_MIME: Record<string, readonly string[]> = {
  'image/png': ['png'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/webp': ['webp'],
  'application/pdf': ['pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'text/plain': ['txt'],
};

export const MAX_PUBLIC_ASSET_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PRIVATE_ASSET_BYTES = 20 * 1024 * 1024; // 20 MB

export const uploadUrlRequestSchema = z
  .object({
    bucketName: z.enum(ALLOWED_BUCKETS),
    assetType: z.enum(['image', 'diagram', 'pdf', 'audio', 'other']),
    mimeType: z.string().trim().min(3).max(120),
    fileSizeBytes: z.number().int().positive().max(MAX_PRIVATE_ASSET_BYTES),
    originalFilename: z.string().trim().min(1).max(200),
    altText: safePlainTextSchema(400).optional(),
  })
  .superRefine((val, ctx) => {
    const ext = val.originalFilename.split('.').pop()?.toLowerCase() ?? '';
    const allowedMimes: readonly string[] =
      val.bucketName === 'public-learning-assets'
        ? PUBLIC_IMAGE_MIME_TYPES
        : PRIVATE_SOURCE_MIME_TYPES;

    if (!allowedMimes.includes(val.mimeType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mimeType'],
        message: `MIME type ${val.mimeType} is not allowed for bucket ${val.bucketName}.`,
      });
    }

    const expectedExts = ALLOWED_EXTENSIONS_BY_MIME[val.mimeType];
    if (!expectedExts || !expectedExts.includes(ext)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['originalFilename'],
        message: `File extension .${ext} does not match declared MIME type ${val.mimeType}.`,
      });
    }

    if (
      val.bucketName === 'public-learning-assets' &&
      val.fileSizeBytes > MAX_PUBLIC_ASSET_BYTES
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fileSizeBytes'],
        message: 'Public learning assets cannot exceed 10 MB.',
      });
    }

    if (val.bucketName === 'public-learning-assets' && !val.altText) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['altText'],
        message: 'Public learning images and diagrams require meaningful alt text.',
      });
    }
  });

export const completeAssetUploadSchema = z.object({
  bucketName: z.enum(ALLOWED_BUCKETS),
  objectPath: z
    .string()
    .trim()
    .min(10)
    .max(300)
    .refine(
      (p) => !p.includes('..') && !p.startsWith('/'),
      'Invalid object path.',
    ),
  assetType: z.enum(['image', 'diagram', 'pdf', 'audio', 'other']),
  mimeType: z.string().trim().min(3).max(120),
  fileSizeBytes: z.number().int().positive().max(MAX_PRIVATE_ASSET_BYTES),
  originalFilename: z.string().trim().min(1).max(200),
  altText: safePlainTextSchema(400).optional(),
});

export const updateAssetMetadataSchema = z.object({
  altText: safePlainTextSchema(400),
});

export const assetQuerySchema = z.object({
  bucketName: z.enum(ALLOWED_BUCKETS).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const assetIdParamSchema = uuidSchema;
