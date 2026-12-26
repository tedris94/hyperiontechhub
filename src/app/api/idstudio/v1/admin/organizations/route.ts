import { requirePlatformAdmin, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { slugifyOrg } from '@/lib/idstudio/schemas'
import { writeAuditLog } from '@/lib/idstudio/services/audit'
import { STARTER_DESIGN } from '@/lib/idstudio/designs'

export async function GET(request: Request) {
  try {
    const { payload } = await requirePlatformAdmin(request)
    const orgs = await payload.find({
      collection: 'idstudio-organizations',
      limit: 100,
      sort: '-createdAt',
      overrideAccess: true,
    })
    const plans = await payload.find({
      collection: 'idstudio-subscription-plans',
      limit: 20,
      overrideAccess: true,
    })
    return Response.json({ organizations: orgs.docs, plans: plans.docs })
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const { user, payload } = await requirePlatformAdmin(request)
    const body = (await request.json()) as {
      name?: string
      type?: string
      ownerEmail?: string
      ownerName?: string
      ownerPassword?: string
      planKey?: string
    }
    if (!body.name?.trim() || !body.ownerEmail?.trim()) {
      throw new IdStudioAuthError('name and ownerEmail required', 400, 'VALIDATION')
    }
    const email = body.ownerEmail.trim().toLowerCase()
    const password = body.ownerPassword || `Id${Math.random().toString(36).slice(2, 10)}!`
    let owner = (
      await payload.find({
        collection: 'users',
        where: { email: { equals: email } },
        limit: 1,
        overrideAccess: true,
      })
    ).docs[0]
    if (!owner) {
      owner = await payload.create({
        collection: 'users',
        data: {
          email,
          password,
          fullName: body.ownerName?.trim() || email.split('@')[0],
          role: 'tenant_member',
        },
        overrideAccess: true,
      })
    }
    let slug = slugifyOrg(body.name)
    const existing = await payload.find({
      collection: 'idstudio-organizations',
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs[0]) slug = `${slug}-${Date.now().toString(36)}`
    const org = await payload.create({
      collection: 'idstudio-organizations',
      data: {
        name: body.name.trim(),
        slug,
        type: body.type || 'company',
        status: 'active',
        deploymentType: 'SAAS',
        country: 'NG',
        timezone: 'Africa/Lagos',
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'idstudio-memberships',
      data: { user: owner.id, organization: org.id, role: 'ORGANIZATION_OWNER', status: 'active' },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'idstudio-brand-kits',
      data: { organization: org.id },
      overrideAccess: true,
    })
    const planKey = body.planKey || 'starter'
    const plans = await payload.find({
      collection: 'idstudio-subscription-plans',
      where: { key: { equals: planKey } },
      limit: 1,
      overrideAccess: true,
    })
    if (plans.docs[0]) {
      await payload.create({
        collection: 'idstudio-subscriptions',
        data: { organization: org.id, plan: plans.docs[0].id, status: 'active' },
        overrideAccess: true,
      })
    }
    const tmpl = await payload.create({
      collection: 'idstudio-templates',
      data: {
        organization: org.id,
        name: `${body.name.trim()} Card`,
        scope: 'ORGANIZATION',
        cardType: 'EMPLOYEE',
        currentVersion: 1,
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'idstudio-template-versions',
      data: { organization: org.id, template: tmpl.id, version: 1, design: STARTER_DESIGN },
      overrideAccess: true,
    })
    await writeAuditLog(
      { payload, userId: String(user.id), organizationId: String(org.id) },
      { action: 'ORGANIZATION_PROVISIONED', resource: 'organization', resourceId: String(org.id) },
    )
    return Response.json(
      {
        organization: org,
        owner: { id: owner.id, email },
        temporaryPassword: body.ownerPassword ? undefined : password,
      },
      { status: 201 },
    )
  } catch (e) {
    return jsonError(e)
  }
}
