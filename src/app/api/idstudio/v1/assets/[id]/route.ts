import { requireOrganizationAccess, jsonError } from '@/lib/idstudio/tenant/context'
import { readAssetBytes } from '@/lib/idstudio/services/assets'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requireOrganizationAccess({ request })
    const file = await readAssetBytes(ctx.payload, id, ctx.organizationId)
    if (!file) {
      return Response.json({ error: { code: 'NOT_FOUND', message: 'Asset not found' } }, { status: 404 })
    }
    return new Response(new Uint8Array(file.buffer), {
      headers: {
        'Content-Type': file.mimeType,
        'Cache-Control': 'private, max-age=3600',
      },
    })
  } catch (e) {
    return jsonError(e)
  }
}
