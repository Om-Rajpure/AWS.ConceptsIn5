import { ZodError } from 'zod';
import { apiError, createRequestId, type ApiErrorCode, type ValidationIssue } from './responses';

export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: ValidationIssue[];

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number,
    details?: ValidationIssue[],
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Please correct the highlighted fields.', details?: ValidationIssue[]) {
    super('VALIDATION_ERROR', message, 400, details);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = 'Authentication is required.') {
    super('UNAUTHENTICATED', message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.') {
    super('FORBIDDEN', message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Requested resource was not found.') {
    super('NOT_FOUND', message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Operation conflicts with current resource state.') {
    super('CONFLICT', message, 409);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = 'Uploaded payload exceeds maximum allowed size.') {
    super('PAYLOAD_TOO_LARGE', message, 413);
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(message = 'Unsupported file or content type.') {
    super('UNSUPPORTED_MEDIA_TYPE', message, 415);
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(message = 'Request cannot be processed in current state.', details?: ValidationIssue[]) {
    super('UNPROCESSABLE_ENTITY', message, 422, details);
  }
}

export function zodToValidationIssues(err: ZodError): ValidationIssue[] {
  return err.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    issue: issue.message,
  }));
}

/**
 * Maps known domain/validation errors to safe API responses without leaking internals.
 */
export function handleApiError(err: unknown, requestId = createRequestId()) {
  if (err instanceof AppError) {
    const extraHeaders =
      'retryAfterSeconds' in err && typeof err.retryAfterSeconds === 'number'
        ? { 'Retry-After': String(err.retryAfterSeconds) }
        : undefined;
    return apiError(err.code, err.message, err.status, err.details, requestId, extraHeaders);
  }

  if (err instanceof ZodError) {
    return apiError(
      'VALIDATION_ERROR',
      'Please correct the highlighted fields.',
      400,
      zodToValidationIssues(err),
      requestId,
    );
  }

  // Handle structured RPC error prefixes raised by database functions
  if (err instanceof Error) {
    const msg = err.message;
    if (msg.startsWith('FORBIDDEN:')) {
      return apiError('FORBIDDEN', 'You do not have permission to perform this action.', 403, undefined, requestId);
    }
    if (msg.startsWith('NOT_FOUND:')) {
      return apiError('NOT_FOUND', 'Requested resource was not found.', 404, undefined, requestId);
    }
    if (msg.startsWith('CONFLICT:')) {
      return apiError('CONFLICT', msg.replace('CONFLICT:', '').trim(), 409, undefined, requestId);
    }
    if (msg.startsWith('UNPROCESSABLE_ENTITY:')) {
      return apiError('UNPROCESSABLE_ENTITY', msg.replace('UNPROCESSABLE_ENTITY:', '').trim(), 422, undefined, requestId);
    }
  }

  console.error('[api_error]', { requestId, errorName: err instanceof Error ? err.name : 'UnknownError' });
  return apiError(
    'INTERNAL_ERROR',
    'An unexpected server error occurred. Please try again later.',
    500,
    undefined,
    requestId,
  );
}
