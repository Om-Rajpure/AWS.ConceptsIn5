import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import {
  ForbiddenError,
  UnauthenticatedError,
  UnprocessableEntityError,
} from '@/lib/api/errors';
import {
  APP_ROLES,
  hasAnyRole,
  type AppRole,
} from '@/lib/auth/roles';

export interface AuthenticatedContext {
  userId: string;
  email: string | null;
  roles: AppRole[];
}

/**
 * Returns the authenticated user context if signed in, or null when unauthenticated/unconfigured.
 * Uses user-scoped Supabase SSR client protected by RLS (users read own roles).
 */
export async function getOptionalUser(): Promise<AuthenticatedContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const { data: roleRows, error: roleError } = await supabase
    .from('user_roles')
    .select('role, expires_at')
    .eq('user_id', user.id);

  if (roleError) {
    throw roleError;
  }

  const activeRoles = (roleRows ?? [])
    .filter((row) => !row.expires_at || row.expires_at > nowIso)
    .map((row) => row.role)
    .filter((role): role is AppRole => (APP_ROLES as readonly string[]).includes(role));

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('account_status')
    .eq('id', user.id)
    .maybeSingle();

  if (profileRow?.account_status === 'suspended') {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    roles: activeRoles.length > 0 ? activeRoles : ['user'],
  };
}

/**
 * Verifies the active Supabase Auth session server-side and loads active roles from user_roles.
 * Never reads roles from client headers, cookies, or user-editable profile fields.
 */
export async function requireUser(): Promise<AuthenticatedContext> {
  if (!isSupabaseConfigured()) {
    throw new UnprocessableEntityError(
      'Supabase environment is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    );
  }

  const ctx = await getOptionalUser();
  if (!ctx) {
    throw new UnauthenticatedError('Valid authenticated session required.');
  }

  return ctx;
}

export async function requireRole(allowedRoles: readonly AppRole[]): Promise<AuthenticatedContext> {
  const ctx = await requireUser();
  if (!hasAnyRole(ctx.roles, allowedRoles)) {
    throw new ForbiddenError('Insufficient permissions for this operation.');
  }
  return ctx;
}

export async function requireAdmin(): Promise<AuthenticatedContext> {
  return requireRole(['admin']);
}
