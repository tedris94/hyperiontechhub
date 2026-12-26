import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import {
  getTemplateWithVersion,
  saveTemplateVersion,
} from '@/lib/idstudio/services/templates'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requirePermission('template.read', { request })
    const result = await getTemplateWithVersion(ctx, id)
    return Response.json(result)
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requirePermission('template.update', { request })
    const body = (await request.json()) as { design?: unknown; notes?: string }
    if (!body.design) throw new IdStudioAuthError('design required', 400, 'VALIDATION')
    const version = await saveTemplateVersion(ctx, id, body.design, body.notes)
    return Response.json({ version }, { status: 201 })
  } catch (e) {
    return jsonError(e)
  }
}
