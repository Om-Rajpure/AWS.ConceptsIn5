import type { SupabaseClient } from '@supabase/supabase-js';

export interface AuditEventInput {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Records an append-only audit trail entry for sensitive editorial or administrative actions.
 * Never store passwords, tokens, or raw source document contents in metadata.
 */
export async function recordAuditEvent(
  adminClient: SupabaseClient,
  input: AuditEventInput,
): Promise<void> {
  const { error } = await adminClient.from('audit_events').insert({
    actor_user_id: input.actorUserId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
  });

  if (error) {
    throw error;
  }
}
