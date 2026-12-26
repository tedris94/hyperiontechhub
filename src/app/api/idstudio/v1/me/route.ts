import { cookies } from 'next/headers'
import { requireAuthenticatedUser, jsonError } from '@/lib/idstudio/tenant/context'
import { IDSTUDIO_ORG_COOKIE, getDeploymentMode, getPrimaryOrgId } from '@/lib/idstudio/config/env'
import { isHubPlatformAdmin } from '@/collections/idstudio/shared'
import { permissionsForRole, type IdStudioRole } from '@/lib/idstudio/permissions/rbac'
import { toId } from '@/lib/idstudio/services/audit'

export async function GET(request: Request) {
  try {
    const { user, payload } = await requireAuthenticatedUser(request)
    const memberships = await payload.find({
      collection: 'idstudio-memberships',
      where: {
        and: [{ user: { equals: user.id } }, { status: { equals: 'active' } }],
      },
      depth: 1,
      limit: 50,
      overrideAccess: true,
    })
    const cookieStore = await cookies()
    const cookieOrg = cookieStore.get(IDSTUDIO_ORG_COOKIE)?.value
    const preferred =
      memberships.docs.find((m) => toId(m.organization) === cookieOrg) || memberships.docs[0]
    const orgId = preferred ? toId(preferred.organization) : isHubPlatformAdmin(user) ? cookieOrg : null
    let organization = null
    if (orgId) {
      organization = await payload.findByID({
        collection: 'idstudio-organizations',
        id: orgId,
        overrideAccess: true,
      })
    }
    const isPlatformAdmin = isHubPlatformAdmin(user)
    const role = (isPlatformAdmin ? 'PLATFORM_ADMIN' : (preferred?.role as IdStudioRole) || 'VIEWER') as IdStudioRole
    return Response.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: (user as { fullName?: string }).fullName,
        role: (user as { role?: string }).role,
      },
      memberships: memberships.docs,
      organization,
      organizationId: orgId,
      membershipRole: preferred?.role || (isPlatformAdmin ? 'PLATFORM_ADMIN' : null),
      permissions: permissionsForRole(role),
      isPlatformAdmin,
      deploymentMode: getDeploymentMode(),
      primaryOrgId: getPrimaryOrgId(),
    })
  } catch (e) {
    return jsonError(e)
  }
}
