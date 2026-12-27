import { IdStudioAuthError, type TenantContext } from '@/lib/idstudio/tenant/context'
import { validateImageUpload } from '@/lib/idstudio/storage'
import { storeAsset } from '@/lib/idstudio/services/assets'

function decodeDataUrl(dataUrl: string): { mimeType: string; buffer: Buffer } {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/)
  if (!match) throw new IdStudioAuthError('Signature must be a PNG, JPEG, or WebP image', 400, 'VALIDATION')
  return { mimeType: match[1], buffer: Buffer.from(match[2], 'base64') }
}

export async function readSignatureUpload(request: Request): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
  const contentType = request.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    const body = (await request.json()) as { dataUrl?: string }
    if (!body.dataUrl) throw new IdStudioAuthError('dataUrl required', 400, 'VALIDATION')
    const decoded = decodeDataUrl(body.dataUrl)
    return { ...decoded, filename: 'signature.png' }
  }
  const form = await request.formData()
  const file = form.get('file')
  if (!(file instanceof File)) throw new IdStudioAuthError('file required', 400, 'VALIDATION')
  return {
    buffer: Buffer.from(await file.arrayBuffer()),
    mimeType: file.type || 'application/octet-stream',
    filename: file.name,
  }
}

export async function storeSignature(
  ctx: TenantContext,
  kind: 'holder-signatures' | 'authorized-signatures',
  upload: { buffer: Buffer; mimeType: string; filename: string },
) {
  const check = validateImageUpload({
    mimeType: upload.mimeType,
    size: upload.buffer.length,
    filename: upload.filename,
  })
  if (!check.ok) throw new IdStudioAuthError(check.error, 400, 'VALIDATION')
  return storeAsset(ctx.payload, {
    organizationId: ctx.organizationId,
    kind,
    buffer: upload.buffer,
    mimeType: upload.mimeType,
    extension: check.extension,
  })
}
