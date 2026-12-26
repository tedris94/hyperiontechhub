import type { Access, Field } from 'payload'

export function isHubPlatformAdmin(user: unknown): boolean {
  const role = (user as { role?: string } | null | undefined)?.role
  return role === 'super_admin' || role === 'admin'
}

export function organizationRelationField(required = true): Field {
  return {
    name: 'organization',
    type: 'relationship',
    relationTo: 'idstudio-organizations',
    required,
    index: true,
  }
}

/**
 * Payload REST is admin-only. Product traffic goes through /api/idstudio/v1,
 * which enforces TenantContext + RBAC and uses overrideAccess.
 */
export const idstudioAccess: Access = ({ req }) => {
  if (!req.user) return false
  return isHubPlatformAdmin(req.user)
}

export const idstudioAdminAccess: Access = ({ req }) => {
  if (!req.user) return false
  return isHubPlatformAdmin(req.user)
}
