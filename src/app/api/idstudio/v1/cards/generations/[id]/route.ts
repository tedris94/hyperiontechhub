import { requireAnyPermission, jsonError } from '@/lib/idstudio/tenant/context'
import { findOrgOwnedById } from '@/lib/idstudio/services/audit'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requireAnyPermission(['card.generate', 'card.export', 'employee.read'], { request })
    const doc = await findOrgOwnedById(ctx.payload, 'idstudio-id-card-generations', id, ctx.organizationId)
    if (!doc) return Response.json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, { status: 404 })
    return Response.json({ doc })
  } catch (e) {
    return jsonError(e)
  }
}
