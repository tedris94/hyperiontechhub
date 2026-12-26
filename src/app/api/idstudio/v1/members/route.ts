import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { IDSTUDIO_ROLES, type IdStudioRole } from '@/lib/idstudio/permissions/rbac'
import { writeAuditLog, asRelId } from '@/lib/idstudio/services/audit'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('users.manage', { request })
    const members = await ctx.payload.find({
      collection: 'idstudio-memberships',
      where: { organization: { equals: ctx.organizationId } },
      depth: 1,
      limit: 100,
      overrideAccess: true,
    })
    return Response.json({ docs: members.docs })
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('users.manage', { request })
    const body = (await request.json()) as {
      email?: string
      fullName?: string
      role?: string
      password?: string
    }
    const email = body.email?.trim().toLowerCase()
    if (!email) throw new IdStudioAuthError('email required', 400, 'VALIDATION')
    const role = (IDSTUDIO_ROLES.includes(body.role as IdStudioRole) ? body.role : 'VIEWER') as IdStudioRole
    if (role === 'PLATFORM_ADMIN') {
      throw new IdStudioAuthError('Cannot assign platform admin from organization settings', 400, 'VALIDATION')
    }
    let user = (
      await ctx.payload.find({
        collection: 'users',
        where: { email: { equals: email } },
        limit: 1,
        overrideAccess: true,
      })
    ).docs[0]
    const tempPassword = body.password || `Id${Math.random().toString(36).slice(2, 10)}!`
    if (!user) {
      user = await ctx.payload.create({
        collection: 'users',
        data: {
          email,
          password: tempPassword,
          fullName: body.fullName?.trim() || email.split('@')[0],
          role: 'tenant_member',
        },
        overrideAccess: true,
      })
    }
    const existing = await ctx.payload.find({
      collection: 'idstudio-memberships',
      where: {
        and: [{ user: { equals: user.id } }, { organization: { equals: ctx.organizationId } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    const membership = existing.docs[0]
      ? await ctx.payload.update({
          collection: 'idstudio-memberships',
          id: existing.docs[0].id,
          data: { role, status: 'active' },
          overrideAccess: true,
        })
      : await ctx.payload.create({
          collection: 'idstudio-memberships',
          data: {
            user: asRelId(user.id),
            organization: asRelId(ctx.organizationId),
            role,
            status: 'active',
          },
          overrideAccess: true,
        })
    await writeAuditLog(ctx, {
      action: 'MEMBER_INVITED',
      resource: 'membership',
      resourceId: String(membership.id),
      metadata: { email, role },
    })
    return Response.json(
      {
        membership,
        createdUser: !existing.docs[0],
        temporaryPassword: body.password ? undefined : tempPassword,
      },
      { status: 201 },
    )
  } catch (e) {
    return jsonError(e)
  }
}
