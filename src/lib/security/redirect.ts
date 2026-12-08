/**
 * Validates auth redirect targets to prevent open-redirect vulnerabilities (Security Spec §11).
 * Allows only relative same-origin paths starting with a single '/'.
 */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('://') ||
    /[\r\n\0]/.test(trimmed) ||
    trimmed.startsWith('/auth/sign-in') ||
    trimmed.startsWith('/auth/sign-up') ||
    trimmed.startsWith('/auth/callback')
  ) {
    return fallback;
  }
  return trimmed;
}
