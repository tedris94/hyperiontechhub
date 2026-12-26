import type { Payload } from 'payload'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import type { User } from '@/payload-types'
import {
  type IdStudioPermission,
  type IdStudioRole,
  roleHasPermission,
} from '@/lib/idstudio/permissions/rbac'
import { getDeploymentMode, getPrimaryOrgId, IDSTUDIO_ORG_COOKIE } from '@/lib/idstudio/config/env'
import { isHubPlatformAdmin } from '@/collections/idstudio/shared'
import { cookies } from 'next/headers'

export class IdStudioAuthError extends Error {
  status: number
  code: string
  constructor(message: string, status = 401, code = 'UNAUTHORIZED') {
    super(message)
    this.status = status
    this.code = code
  }
}

export interface TenantContext {
  userId: string
  user: User
  organizationId: string
  membershipId: string
  role: IdStudioRole
  permissions: readonly IdStudioPermission[]
  deploymentType: 'SAAS' | 'DEDICATED'
  isPlatformAdmin: boolean
  payload: Payload
}

async function getPayloadClient(): Promise<Payload> {
  return getPayload({ config })
}

function relId(value: unknown): string | null {
  if (!value) return null
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return String((value as { id: string | number }).id)
  }
  return null
}

export async function requireAuthenticatedUser(request?: Request): Promise<{
  user: User
  payload: Payload
}> {
  const user = await getCurrentUser(request)
  if (!user) throw new IdStudioAuthError('Authentication required', 401, 'UNAUTHENTICATED')
  const payload = await getPayloadClient()
  return { user, payload }
}

export async function requireOrganizationAccess(options?: {
  request?: Request
  organizationId?: string | null
  permission?: IdStudioPermission
}): Promise<TenantContext> {
  const { user, payload } = await requireAuthenticatedUser(options?.request)
  const isPlatformAdmin = isHubPlatformAdmin(user)
  const deploymentMode = getDeploymentMode()

  let organizationId = options?.organizationId || null

  if (deploymentMode === 'DEDICATED') {
    const primary = getPrimaryOrgId()
    if (!primary) {
      throw new IdStudioAuthError('Dedicated mode misconfigured', 500, 'DEDICATED_MISCONFIGURED')
    }
    organizationId = primary
  }

  if (!organizationId) {
    const cookieStore = await cookies()
    organizationId = cookieStore.get(IDSTUDIO_ORG_COOKIE)?.value || null
  }

  const membershipQuery: Record<string, unknown> = {
    and: [
      { user: { equals: user.id } },
      { status: { equals: 'active' } },
      ...(organizationId ? [{ organization: { equals: organizationId } }] : []),
    ],
  }

  const memberships = await payload.find({
    collection: 'idstudio-memberships',
    where: membershipQuery as never,
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })

  let membership = memberships.docs[0]

  if (!membership && isPlatformAdmin && organizationId) {
    // Platform admins may operate on any org without membership for admin tooling
    const org = await payload.findByID({
      collection: 'idstudio-organizations',
      id: organizationId,
      overrideAccess: true,
    })
    if (!org || (org as { deletedAt?: string }).deletedAt) {
      throw new IdStudioAuthError('Organization not found', 404, 'ORG_NOT_FOUND')
    }
    const role: IdStudioRole = 'PLATFORM_ADMIN'
    const { permissionsForRole } = await import('@/lib/idstudio/permissions/rbac')
    return {
      userId: String(user.id),
      user,
      organizationId: String(org.id),
      membershipId: 'platform',
      role,
      permissions: permissionsForRole(role),
      deploymentType: ((org as { deploymentType?: string }).deploymentType as 'SAAS' | 'DEDICATED') || 'SAAS',
      isPlatformAdmin: true,
      payload,
    }
  }

  if (!membership && !organizationId) {
    const any = await payload.find({
      collection: 'idstudio-memberships',
      where: {
        and: [{ user: { equals: user.id } }, { status: { equals: 'active' } }],
      },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    membership = any.docs[0]
  }

  if (!membership) {
    throw new IdStudioAuthError('No organization membership', 403, 'NO_MEMBERSHIP')
  }

  const orgId = relId(membership.organization)
  if (!orgId) throw new IdStudioAuthError('Invalid membership', 403, 'INVALID_MEMBERSHIP')

  const org =
    typeof membership.organization === 'object' && membership.organization !== null
      ? membership.organization
      : await payload.findByID({
          collection: 'idstudio-organizations',
          id: orgId,
          overrideAccess: true,
        })

  if (!org || (org as { deletedAt?: string | null }).deletedAt) {
    throw new IdStudioAuthError('Organization not found', 404, 'ORG_NOT_FOUND')
  }
  if ((org as { status?: string }).status === 'suspended') {
    throw new IdStudioAuthError('Organization suspended', 403, 'ORG_SUSPENDED')
  }

  const role = (membership.role as IdStudioRole) || 'VIEWER'
  const { permissionsForRole } = await import('@/lib/idstudio/permissions/rbac')
  const permissions = permissionsForRole(isPlatformAdmin ? 'PLATFORM_ADMIN' : role)

  if (options?.permission && !roleHasPermission(isPlatformAdmin ? 'PLATFORM_ADMIN' : role, options.permission)) {
    throw new IdStudioAuthError('Permission denied', 403, 'FORBIDDEN')
  }

  return {
    userId: String(user.id),
    user,
    organizationId: orgId,
    membershipId: String(membership.id),
    role: isPlatformAdmin ? 'PLATFORM_ADMIN' : role,
    permissions,
    deploymentType: ((org as { deploymentType?: string }).deploymentType as 'SAAS' | 'DEDICATED') || 'SAAS',
    isPlatformAdmin,
    payload,
  }
}

export async function requirePermission(
  permission: IdStudioPermission,
  options?: { request?: Request; organizationId?: string | null },
): Promise<TenantContext> {
  return requireOrganizationAccess({ ...options, permission })
}

export async function requireAnyPermission(
  permissions: IdStudioPermission[],
  options?: { request?: Request; organizationId?: string | null },
): Promise<TenantContext> {
  const ctx = await requireOrganizationAccess(options)
  if (!permissions.some((p) => ctx.permissions.includes(p))) {
    throw new IdStudioAuthError('Permission denied', 403, 'FORBIDDEN')
  }
  return ctx
}

export async function requirePlatformAdmin(request?: Request): Promise<{
  user: User
  payload: Payload
}> {
  const { user, payload } = await requireAuthenticatedUser(request)
  if (!isHubPlatformAdmin(user)) {
    throw new IdStudioAuthError('Platform admin required', 403, 'PLATFORM_ADMIN_REQUIRED')
  }
  return { user, payload }
}

export function assertSameOrganization(resourceOrgId: string | null | undefined, ctx: TenantContext) {
  if (!resourceOrgId || String(resourceOrgId) !== String(ctx.organizationId)) {
    throw new IdStudioAuthError('Resource not found', 404, 'TENANT_ISOLATION')
  }
}

export function jsonError(error: unknown): Response {
  if (error instanceof IdStudioAuthError) {
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status })
  }
  console.error('[idstudio]', error)
  return Response.json(
    { error: { code: 'INTERNAL', message: 'An unexpected error occurred' } },
    { status: 500 },
  )
}
