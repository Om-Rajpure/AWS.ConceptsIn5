import { describe, expect, it } from 'vitest';
import { validateQuestionPublishInvariants } from '@/lib/validation/question.schemas';
import { uploadUrlRequestSchema } from '@/lib/validation/asset.schemas';

describe('Question publish invariants', () => {
  it('requires exactly 1 correct option for MCQ single-select', () => {
    expect(
      validateQuestionPublishInvariants({
        questionType: 'mcq_single',
        explanation: 'Option A is correct because of Multi-AZ isolation.',
        options: [{ is_correct: true }, { is_correct: false }],
      }),
    ).toEqual([]);

    expect(
      validateQuestionPublishInvariants({
        questionType: 'mcq_single',
        explanation: 'Valid explanation text.',
        options: [{ is_correct: true }, { is_correct: true }],
      }).length,
    ).toBeGreaterThan(0);

    expect(
      validateQuestionPublishInvariants({
        questionType: 'mcq_single',
        explanation: 'Valid explanation text.',
        options: [{ is_correct: false }, { is_correct: false }],
      }).length,
    ).toBeGreaterThan(0);
  });

  it('requires at least 2 options and at least 1 correct option for MSQ multi-select', () => {
    expect(
      validateQuestionPublishInvariants({
        questionType: 'msq_multiple',
        explanation: 'Options A and C both apply.',
        options: [{ is_correct: true }, { is_correct: false }, { is_correct: true }],
      }),
    ).toEqual([]);

    expect(
      validateQuestionPublishInvariants({
        questionType: 'msq_multiple',
        explanation: 'Too few options.',
        options: [{ is_correct: true }],
      }).length,
    ).toBeGreaterThan(0);
  });
});

describe('Asset upload security validation', () => {
  it('accepts allowlisted public PNG with alt text and rejects SVG/HTML/mismatch', () => {
    const validPng = uploadUrlRequestSchema.safeParse({
      bucketName: 'public-learning-assets',
      assetType: 'diagram',
      mimeType: 'image/png',
      fileSizeBytes: 120_000,
      originalFilename: 'vpc-diagram.png',
      altText: 'Conceptual VPC public and private subnet layout',
    });
    expect(validPng.success).toBe(true);

    const missingAlt = uploadUrlRequestSchema.safeParse({
      bucketName: 'public-learning-assets',
      assetType: 'image',
      mimeType: 'image/png',
      fileSizeBytes: 50_000,
      originalFilename: 'diagram.png',
    });
    expect(missingAlt.success).toBe(false);

    const svgBlocked = uploadUrlRequestSchema.safeParse({
      bucketName: 'public-learning-assets',
      assetType: 'diagram',
      mimeType: 'image/svg+xml',
      fileSizeBytes: 5_000,
      originalFilename: 'xss.svg',
      altText: 'Diagram',
    });
    expect(svgBlocked.success).toBe(false);

    const htmlBlocked = uploadUrlRequestSchema.safeParse({
      bucketName: 'private-source-material',
      assetType: 'other',
      mimeType: 'text/html',
      fileSizeBytes: 5_000,
      originalFilename: 'payload.html',
    });
    expect(htmlBlocked.success).toBe(false);

    const mimeMismatch = uploadUrlRequestSchema.safeParse({
      bucketName: 'private-source-material',
      assetType: 'pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 5_000,
      originalFilename: 'trick.exe',
    });
    expect(mimeMismatch.success).toBe(false);
  });
});
