export const APP_ROLES = ['user', 'admin'] as const;
export type AppRole = (typeof APP_ROLES)[number];

export const ADMIN_ONLY_ROLES: readonly AppRole[] = ['admin'];

export function hasAnyRole(userRoles: readonly AppRole[], allowedRoles: readonly AppRole[]): boolean {
  return allowedRoles.some((role) => userRoles.includes(role));
}

export function isAdmin(userRoles: readonly AppRole[]): boolean {
  return hasAnyRole(userRoles, ADMIN_ONLY_ROLES);
}

export function canAccessAdminStudio(userRoles: readonly AppRole[]): boolean {
  return isAdmin(userRoles);
}
