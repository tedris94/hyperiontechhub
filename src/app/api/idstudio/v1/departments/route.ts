import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { asRelId } from '@/lib/idstudio/services/audit'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('employee.read', { request })
    const [departments, branches] = await Promise.all([
      ctx.payload.find({
        collection: 'idstudio-departments',
        where: { organization: { equals: ctx.organizationId } },
        limit: 200,
        overrideAccess: true,
      }),
      ctx.payload.find({
        collection: 'idstudio-branches',
        where: { organization: { equals: ctx.organizationId } },
        limit: 200,
        overrideAccess: true,
      }),
    ])
    return Response.json({ departments: departments.docs, branches: branches.docs })
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('organization.manage', { request })
    const body = (await request.json()) as { kind?: 'department' | 'branch'; name?: string; code?: string }
    if (!body.name?.trim() || !body.kind) {
      throw new IdStudioAuthError('kind and name required', 400, 'VALIDATION')
    }
    const collection = body.kind === 'branch' ? 'idstudio-branches' : 'idstudio-departments'
    const doc = await ctx.payload.create({
      collection,
      data: {
        organization: asRelId(ctx.organizationId),
        name: body.name.trim(),
        code: body.code,
      },
      overrideAccess: true,
    })
    return Response.json({ doc }, { status: 201 })
  } catch (e) {
    return jsonError(e)
  }
}
