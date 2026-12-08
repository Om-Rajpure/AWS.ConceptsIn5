export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

/**
 * Shared JSON fetch helper for Admin Studio client workspaces.
 * Unwraps the standard `{ success, data, error }` envelope and throws a clear error message on failure.
 */
export async function adminFetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !payload?.success || payload.data === undefined) {
    throw new Error(payload?.error?.message ?? `Request failed with status ${res.status}`);
  }
  return payload.data;
}
