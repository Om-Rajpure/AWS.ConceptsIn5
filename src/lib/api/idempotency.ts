import crypto from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ConflictError, ValidationError } from '@/lib/api/errors';

export function hashRequestPayload(payload: unknown): string {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload ?? null))
    .digest('hex');
}

export interface IdempotencyRecord {
  id: string;
  request_hash: string;
  response_status: number;
  response_body: unknown;
}

/**
 * Enforces idempotency semantics per API Specification §14.1:
 * - Same key + same payload => returns cached result
 * - Same key + different payload => throws 409 CONFLICT
 */
export async function executeWithIdempotency<T>(params: {
  adminClient: SupabaseClient;
  actorUserId: string;
  operation: string;
  idempotencyKey: string | null;
  payload: unknown;
  execute: () => Promise<{ status: number; body: T }>;
}): Promise<{ status: number; body: T; replayed: boolean }> {
  const { adminClient, actorUserId, operation, idempotencyKey, payload, execute } = params;

  if (!idempotencyKey) {
    const result = await execute();
    return { ...result, replayed: false };
  }

  const trimmed = idempotencyKey.trim();
  if (trimmed.length < 8 || trimmed.length > 128) {
    throw new ValidationError('Idempotency-Key header must be between 8 and 128 characters.');
  }

  const requestHash = hashRequestPayload(payload);

  const { data: existing, error: lookupError } = await adminClient
    .from('api_idempotency_keys')
    .select('id, request_hash, response_status, response_body')
    .eq('actor_user_id', actorUserId)
    .eq('operation', operation)
    .eq('idempotency_key', trimmed)
    .maybeSingle();

  if (lookupError) {
    throw lookupError;
  }

  if (existing) {
    const record = existing as IdempotencyRecord;
    if (record.request_hash !== requestHash) {
      throw new ConflictError('Idempotency-Key was already used with a different request payload.');
    }
    return {
      status: record.response_status,
      body: record.response_body as T,
      replayed: true,
    };
  }

  const result = await execute();

  await adminClient.from('api_idempotency_keys').insert({
    actor_user_id: actorUserId,
    operation,
    idempotency_key: trimmed,
    request_hash: requestHash,
    response_status: result.status,
    response_body: result.body,
  });

  return { ...result, replayed: false };
}
