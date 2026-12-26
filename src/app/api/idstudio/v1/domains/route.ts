import { randomBytes } from 'crypto'
import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { writeAuditLog, asRelId } from '@/lib/idstudio/services/audit'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('domain.manage', { request })
    const result = await ctx.payload.find({
      collection: 'idstudio-domains',
      where: { organization: { equals: ctx.organizationId } },
      limit: 50,
      overrideAccess: true,
    })
    return Response.json(result)
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('domain.manage', { request })
    const body = (await request.json()) as { hostname?: string }
    if (!body.hostname?.trim()) throw new IdStudioAuthError('hostname required', 400, 'VALIDATION')
    const hostname = body.hostname.trim().toLowerCase()
    const token = `hid-verify-${randomBytes(16).toString('hex')}`
    const doc = await ctx.payload.create({
      collection: 'idstudio-domains',
      data: {
        organization: asRelId(ctx.organizationId),
        hostname,
        verificationToken: token,
        verificationStatus: 'pending',
        sslStatus: 'pending',
        isPrimary: false,
      },
      overrideAccess: true,
    })
    await writeAuditLog(ctx, {
      action: 'DOMAIN_ADDED',
      resource: 'domain',
      resourceId: String(doc.id),
    })
    return Response.json({ doc }, { status: 201 })
  } catch (e) {
    return jsonError(e)
  }
}
