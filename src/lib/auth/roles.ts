export const APP_ROLES = ['learner', 'editor', 'publisher', 'admin'] as const;
export type AppRole = (typeof APP_ROLES)[number];

export const EDITOR_PLUS_ROLES: readonly AppRole[] = ['editor', 'publisher', 'admin'];
export const PUBLISHER_PLUS_ROLES: readonly AppRole[] = ['publisher', 'admin'];
export const ADMIN_ONLY_ROLES: readonly AppRole[] = ['admin'];

export function hasAnyRole(userRoles: readonly AppRole[], allowedRoles: readonly AppRole[]): boolean {
  return allowedRoles.some((role) => userRoles.includes(role));
}

export function canEditContent(userRoles: readonly AppRole[]): boolean {
  return hasAnyRole(userRoles, EDITOR_PLUS_ROLES);
}

export function canPublishContent(userRoles: readonly AppRole[]): boolean {
  return hasAnyRole(userRoles, PUBLISHER_PLUS_ROLES);
}

export function canReviewContent(userRoles: readonly AppRole[]): boolean {
  return hasAnyRole(userRoles, PUBLISHER_PLUS_ROLES);
}

export function canManageRoles(userRoles: readonly AppRole[]): boolean {
  return hasAnyRole(userRoles, ADMIN_ONLY_ROLES);
}
