import { requirePermission, requireAnyPermission, jsonError } from '@/lib/idstudio/tenant/context'
import { revokeCard } from '@/lib/idstudio/services/cards'
import { findOrgOwnedById } from '@/lib/idstudio/services/audit'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requireAnyPermission(['card.export', 'card.print', 'employee.read', 'card.generate'], {
      request,
    })
    const doc = await findOrgOwnedById(ctx.payload, 'idstudio-id-cards', id, ctx.organizationId)
    if (!doc) return Response.json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, { status: 404 })
    return Response.json({ doc })
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requirePermission('card.revoke', { request })
    const body = (await request.json().catch(() => ({}))) as { reason?: string; action?: string }
    if (body.action === 'revoke' || !body.action) {
      const doc = await revokeCard(ctx, id, body.reason)
      return Response.json({ doc })
    }
    return Response.json({ error: { code: 'BAD_ACTION', message: 'Unknown action' } }, { status: 400 })
  } catch (e) {
    return jsonError(e)
  }
}
