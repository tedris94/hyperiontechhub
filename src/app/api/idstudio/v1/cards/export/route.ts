import { requireAnyPermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { toId } from '@/lib/idstudio/services/audit'
import { readAssetBytes } from '@/lib/idstudio/services/assets'
import { renderPrintSheetPdf } from '@/lib/idstudio/render'
import { buildZip } from '@/lib/idstudio/zip'

export async function POST(request: Request) {
  try {
    const ctx = await requireAnyPermission(['card.export', 'card.print'], { request })
    const body = (await request.json()) as { cardIds?: string[]; format?: 'zip' | 'sheet' }
    const ids = body.cardIds || []
    if (!ids.length) throw new IdStudioAuthError('cardIds required', 400, 'VALIDATION')
    const files: { name: string; data: Buffer }[] = []
    const sheetCards: { front: Buffer; back: Buffer }[] = []
    for (const id of ids) {
      const card = await ctx.payload.findByID({
        collection: 'idstudio-id-cards',
        id,
        overrideAccess: true,
      })
      if (!card || toId((card as { organization?: unknown }).organization) !== ctx.organizationId) continue
      const frontId = toId((card as { frontAsset?: unknown }).frontAsset)
      const backId = toId((card as { backAsset?: unknown }).backAsset)
      const pdfId = toId((card as { pdfAsset?: unknown }).pdfAsset)
      const number = (card as { cardNumber?: string }).cardNumber || id
      if (body.format === 'sheet') {
        if (!frontId || !backId) continue
        const front = await readAssetBytes(ctx.payload, frontId, ctx.organizationId)
        const back = await readAssetBytes(ctx.payload, backId, ctx.organizationId)
        if (front && back) sheetCards.push({ front: front.buffer, back: back.buffer })
      } else if (pdfId) {
        const pdf = await readAssetBytes(ctx.payload, pdfId, ctx.organizationId)
        if (pdf) files.push({ name: `${number}.pdf`, data: pdf.buffer })
      }
    }
    if (body.format === 'sheet') {
      if (!sheetCards.length) throw new IdStudioAuthError('No printable cards', 409, 'NOT_RENDERED')
      const pdf = await renderPrintSheetPdf(sheetCards)
      return new Response(new Uint8Array(pdf), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="id-cards-sheet.pdf"',
        },
      })
    }
    if (!files.length) throw new IdStudioAuthError('No downloadable cards', 409, 'NOT_RENDERED')
    const zip = buildZip(files)
    return new Response(new Uint8Array(zip), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="id-cards.zip"',
      },
    })
  } catch (e) {
    return jsonError(e)
  }
}
