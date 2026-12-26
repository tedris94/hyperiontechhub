import { requireAnyPermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { findOrgOwnedById, toId } from '@/lib/idstudio/services/audit'
import { readAssetBytes } from '@/lib/idstudio/services/assets'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requireAnyPermission(['card.export', 'card.print', 'card.generate'], { request })
    const card = await findOrgOwnedById(ctx.payload, 'idstudio-id-cards', id, ctx.organizationId)
    if (!card) throw new IdStudioAuthError('Card not found', 404, 'NOT_FOUND')
    const url = new URL(request.url)
    const format = (url.searchParams.get('format') || 'pdf').toLowerCase()
    const side = (url.searchParams.get('side') || 'front').toLowerCase()
    const assetId =
      format === 'png'
        ? toId(side === 'back' ? (card as { backAsset?: unknown }).backAsset : (card as { frontAsset?: unknown }).frontAsset)
        : toId((card as { pdfAsset?: unknown }).pdfAsset)
    if (!assetId) throw new IdStudioAuthError('Card files are not ready', 409, 'NOT_RENDERED')
    const file = await readAssetBytes(ctx.payload, assetId, ctx.organizationId)
    if (!file) throw new IdStudioAuthError('Card files are not ready', 409, 'NOT_RENDERED')
    const filename = `${(card as { cardNumber?: string }).cardNumber || 'card'}.${format === 'png' ? 'png' : 'pdf'}`
    return new Response(new Uint8Array(file.buffer), {
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (e) {
    return jsonError(e)
  }
}
