import crypto from 'crypto';
import { NextResponse } from 'next/server';

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'UNPROCESSABLE_ENTITY'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ValidationIssue {
  field: string;
  issue: string;
}

export function createRequestId(): string {
  return crypto.randomUUID();
}

export function apiSuccess<T>(
  data: T,
  status = 200,
  meta?: Record<string, unknown>,
  requestId = createRequestId(),
  headers?: HeadersInit,
) {
  return NextResponse.json(
    {
      data,
      meta: {
        requestId,
        ...meta,
      },
    },
    { status, headers },
  );
}

/**
 * Private user-scoped response helper that prevents shared caching of authenticated learner data.
 */
export function apiPrivateSuccess<T>(
  data: T,
  status = 200,
  meta?: Record<string, unknown>,
  requestId = createRequestId(),
) {
  return apiSuccess(data, status, meta, requestId, {
    'Cache-Control': 'private, no-store, max-age=0',
  });
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: ValidationIssue[],
  requestId = createRequestId(),
  headers?: HeadersInit,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
        requestId,
      },
    },
    { status, headers },
  );
}
