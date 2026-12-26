/** ID Studio RBAC — permissions are enforced server-side only. */

export const IDSTUDIO_ROLES = [
  'PLATFORM_ADMIN',
  'ORGANIZATION_OWNER',
  'ORGANIZATION_ADMIN',
  'HR_MANAGER',
  'DESIGNER',
  'PRINTER',
  'VIEWER',
] as const

export type IdStudioRole = (typeof IDSTUDIO_ROLES)[number]

export const IDSTUDIO_PERMISSIONS = [
  'employee.read',
  'employee.create',
  'employee.update',
  'employee.delete',
  'employee.import',
  'template.read',
  'template.create',
  'template.update',
  'template.delete',
  'card.generate',
  'card.approve',
  'card.print',
  'card.export',
  'card.revoke',
  'brand.manage',
  'organization.manage',
  'billing.manage',
  'domain.manage',
  'audit.read',
  'users.manage',
  'deployment.manage',
  'platform.manage',
] as const

export type IdStudioPermission = (typeof IDSTUDIO_PERMISSIONS)[number]

const ALL_ORG: IdStudioPermission[] = IDSTUDIO_PERMISSIONS.filter((p) => p !== 'platform.manage')

const ROLE_PERMISSIONS: Record<IdStudioRole, readonly IdStudioPermission[]> = {
  PLATFORM_ADMIN: [...IDSTUDIO_PERMISSIONS],
  ORGANIZATION_OWNER: ALL_ORG,
  ORGANIZATION_ADMIN: ALL_ORG.filter((p) => p !== 'deployment.manage'),
  HR_MANAGER: [
    'employee.read',
    'employee.create',
    'employee.update',
    'employee.delete',
    'employee.import',
    'template.read',
    'card.generate',
    'card.approve',
    'card.print',
    'card.export',
    'card.revoke',
    'audit.read',
  ],
  DESIGNER: [
    'employee.read',
    'template.read',
    'template.create',
    'template.update',
    'card.generate',
    'card.export',
    'brand.manage',
  ],
  PRINTER: ['employee.read', 'template.read', 'card.print', 'card.export', 'card.generate'],
  VIEWER: ['employee.read', 'template.read', 'audit.read'],
}

export function permissionsForRole(role: IdStudioRole): readonly IdStudioPermission[] {
  return ROLE_PERMISSIONS[role] ?? []
}

export function roleHasPermission(role: IdStudioRole, permission: IdStudioPermission): boolean {
  return permissionsForRole(role).includes(permission)
}

export const RESERVED_ORG_SLUGS = new Set([
  'www',
  'app',
  'api',
  'admin',
  'billing',
  'support',
  'help',
  'docs',
  'status',
  'mail',
  'verify',
  'id',
  'idstudio',
  'platform',
  'login',
  'register',
  'onboarding',
])
