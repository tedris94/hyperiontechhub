import { cookies } from 'next/headers'
import { RESERVED_ORG_SLUGS } from '@/lib/idstudio/permissions/rbac'
import { slugifyOrg } from '@/lib/idstudio/schemas'
import {
  requireAuthenticatedUser,
  requireOrganizationAccess,
  requirePlatformAdmin,
  jsonError,
  IdStudioAuthError,
} from '@/lib/idstudio/tenant/context'
import { writeAuditLog } from '@/lib/idstudio/services/audit'
import { parseCustomFieldDefs } from '@/lib/idstudio/customFields'
import { IDSTUDIO_ORG_COOKIE } from '@/lib/idstudio/config/env'
import { getDeploymentMode, getPrimaryOrgId } from '@/lib/idstudio/config/env'
import { sendWorkspaceReadyEmail } from '@/lib/idstudio/emails'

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
    return Response.json({
      user: { id: user.id, email: user.email, name: (user as { name?: string }).name },
      memberships: memberships.docs,
      deploymentMode: getDeploymentMode(),
      primaryOrgId: getPrimaryOrgId(),
    })
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const { user, payload } = await requireAuthenticatedUser(request)
    const body = (await request.json()) as {
      name?: string
      slug?: string
      type?: string
      email?: string
      phone?: string
      website?: string
      address?: string
      country?: string
      primaryColor?: string
      secondaryColor?: string
      accentColor?: string
    }
    if (!body.name?.trim()) throw new IdStudioAuthError('Organization name required', 400, 'VALIDATION')
    let slug = (body.slug || slugifyOrg(body.name)).toLowerCase()
    if (RESERVED_ORG_SLUGS.has(slug)) {
      throw new IdStudioAuthError('Slug is reserved', 400, 'RESERVED_SLUG')
    }
    const existing = await payload.find({
      collection: 'idstudio-organizations',
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs.length) {
      slug = `${slug}-${Date.now().toString(36)}`
    }
    const org = await payload.create({
      collection: 'idstudio-organizations',
      data: {
        name: body.name.trim(),
        slug,
        type: body.type || 'company',
        status: 'trial',
        deploymentType: 'SAAS',
        primaryColor: body.primaryColor || '#1A2BC2',
        secondaryColor: body.secondaryColor || '#0D0D52',
        accentColor: body.accentColor || '#4F6AFF',
        email: body.email,
        phone: body.phone,
        website: body.website,
        address: body.address,
        timezone: 'Africa/Lagos',
        country: body.country || 'NG',
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'idstudio-memberships',
      data: {
        user: user.id,
        organization: org.id,
        role: 'ORGANIZATION_OWNER',
        status: 'active',
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'idstudio-brand-kits',
      data: {
        organization: org.id,
        primaryColor: body.primaryColor || '#1A2BC2',
        secondaryColor: body.secondaryColor || '#0D0D52',
        accentColor: body.accentColor || '#4F6AFF',
      },
      overrideAccess: true,
    })
    const systemTmpl = await payload.find({
      collection: 'idstudio-templates',
      where: { scope: { equals: 'SYSTEM' } },
      limit: 1,
      sort: 'name',
      overrideAccess: true,
    })
    if (systemTmpl.docs[0]) {
      const versions = await payload.find({
        collection: 'idstudio-template-versions',
        where: { template: { equals: systemTmpl.docs[0].id } },
        sort: '-version',
        limit: 1,
        overrideAccess: true,
      })
      const orgTmpl = await payload.create({
        collection: 'idstudio-templates',
        data: {
          organization: org.id,
          name: `${body.name.trim()} Card`,
          scope: 'ORGANIZATION',
          cardType: 'EMPLOYEE',
          duplicatedFrom: systemTmpl.docs[0].id,
          currentVersion: 1,
        },
        overrideAccess: true,
      })
      await payload.create({
        collection: 'idstudio-template-versions',
        data: {
          organization: org.id,
          template: orgTmpl.id,
          version: 1,
          design: versions.docs[0]?.design || {},
        },
        overrideAccess: true,
      })
    }
    const plans = await payload.find({
      collection: 'idstudio-subscription-plans',
      where: { key: { equals: 'starter' } },
      limit: 1,
      overrideAccess: true,
    })
    if (plans.docs[0]) {
      await payload.create({
        collection: 'idstudio-subscriptions',
        data: {
          organization: org.id,
          plan: plans.docs[0].id,
          status: 'trialing',
        },
        overrideAccess: true,
      })
    }
    const cookieStore = await cookies()
    cookieStore.set(IDSTUDIO_ORG_COOKIE, String(org.id), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    })
    await writeAuditLog(
      { payload, userId: String(user.id), organizationId: String(org.id) },
      { action: 'ORGANIZATION_CREATED', resource: 'organization', resourceId: String(org.id) },
    )
    if (user.email) {
      void sendWorkspaceReadyEmail({
        to: user.email,
        name: (user as { fullName?: string }).fullName || 'there',
        organizationName: body.name.trim(),
      })
    }
    return Response.json({ organization: org }, { status: 201 })
  } catch (e) {
    return jsonError(e)
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      organizationId?: string
      name?: string
      email?: string
      phone?: string
      website?: string
      address?: string
      country?: string
      primaryColor?: string
      secondaryColor?: string
      accentColor?: string
      customFieldDefs?: unknown
      authorizedOfficerName?: string
    }
    if (body.organizationId && !body.name && !body.email && !body.phone && !body.address && body.customFieldDefs === undefined && body.authorizedOfficerName === undefined) {
      const ctx = await requireOrganizationAccess({ request, organizationId: body.organizationId })
      const cookieStore = await cookies()
      cookieStore.set(IDSTUDIO_ORG_COOKIE, ctx.organizationId, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      })
      return Response.json({ organizationId: ctx.organizationId })
    }
    const { requirePermission } = await import('@/lib/idstudio/tenant/context')
    const ctx = await requirePermission('organization.manage', { request })
    const org = await ctx.payload.update({
      collection: 'idstudio-organizations',
      id: ctx.organizationId,
      data: {
        ...(body.name ? { name: body.name.trim() } : {}),
        ...(body.email !== undefined ? { email: body.email } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.website !== undefined ? { website: body.website } : {}),
        ...(body.address !== undefined ? { address: body.address } : {}),
        ...(body.country !== undefined ? { country: body.country } : {}),
        ...(body.primaryColor ? { primaryColor: body.primaryColor } : {}),
        ...(body.secondaryColor ? { secondaryColor: body.secondaryColor } : {}),
        ...(body.accentColor ? { accentColor: body.accentColor } : {}),
        ...(body.customFieldDefs !== undefined ? { customFieldDefs: parseCustomFieldDefs(body.customFieldDefs) } : {}),
        ...(body.authorizedOfficerName !== undefined ? { authorizedOfficerName: body.authorizedOfficerName } : {}),
      },
      overrideAccess: true,
    })
    return Response.json({ organization: org })
  } catch (e) {
    return jsonError(e)
  }
}

// silence unused for platform admin helper import used by other routes pattern
void requirePlatformAdmin
