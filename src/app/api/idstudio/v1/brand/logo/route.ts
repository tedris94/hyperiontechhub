import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { validateImageUpload } from '@/lib/idstudio/storage'
import { storeAsset } from '@/lib/idstudio/services/assets'
import { updateBrandKit } from '@/lib/idstudio/services/templates'

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('brand.manage', { request })
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) throw new IdStudioAuthError('file required', 400, 'VALIDATION')
    const buffer = Buffer.from(await file.arrayBuffer())
    const check = validateImageUpload({
      mimeType: file.type || 'application/octet-stream',
      size: buffer.length,
      filename: file.name,
    })
    if (!check.ok) throw new IdStudioAuthError(check.error, 400, 'VALIDATION')
    const stored = await storeAsset(ctx.payload, {
      organizationId: ctx.organizationId,
      kind: 'brand-logo',
      buffer,
      mimeType: file.type,
      extension: check.extension,
    })
    const doc = await updateBrandKit(ctx, { logoUrl: stored.url })
    await ctx.payload.update({
      collection: 'idstudio-organizations',
      id: ctx.organizationId,
      data: { logoUrl: stored.url },
      overrideAccess: true,
    })
    return Response.json({ doc, url: stored.url })
  } catch (e) {
    return jsonError(e)
  }
}
