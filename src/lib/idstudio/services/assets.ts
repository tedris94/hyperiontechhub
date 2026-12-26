import type { Payload } from 'payload'
import { getObjectStorage, assetPublicPath } from '@/lib/idstudio/storage'
import { toId, asRelId } from '@/lib/idstudio/services/audit'

export async function storeAsset(
  payload: Payload,
  input: {
    organizationId: string
    kind: string
    buffer: Buffer
    mimeType: string
    extension: string
    width?: number
    height?: number
  },
) {
  const stored = await getObjectStorage().put({
    organizationId: input.organizationId,
    kind: input.kind,
    buffer: input.buffer,
    mimeType: input.mimeType,
    extension: input.extension,
  })
  const fileData = input.buffer.toString('base64')
  const asset = await payload.create({
    collection: 'idstudio-assets',
    data: {
      organization: asRelId(input.organizationId),
      storageKey: stored.storageKey,
      mimeType: stored.mimeType,
      size: stored.size,
      width: input.width,
      height: input.height,
      url: stored.url,
      fileData,
    },
    overrideAccess: true,
  })
  const url = stored.url || assetPublicPath(asset.id)
  if (!stored.url) {
    await payload.update({
      collection: 'idstudio-assets',
      id: asset.id,
      data: { url },
      overrideAccess: true,
    })
  }
  return { asset, url, storageKey: stored.storageKey }
}

export async function readAssetBytes(
  payload: Payload,
  assetId: string,
  organizationId?: string,
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const asset = await payload.findByID({
    collection: 'idstudio-assets',
    id: assetId,
    overrideAccess: true,
  })
  if (!asset) return null
  if (organizationId && toId((asset as { organization?: unknown }).organization) !== String(organizationId)) {
    return null
  }
  const storageKey = (asset as { storageKey?: string }).storageKey
  const mimeType = (asset as { mimeType?: string }).mimeType || 'application/octet-stream'
  if (storageKey) {
    const local = await getObjectStorage().get(storageKey)
    if (local) return { buffer: local, mimeType }
  }
  const fileData = (asset as { fileData?: string | null }).fileData
  if (fileData) {
    return { buffer: Buffer.from(fileData, 'base64'), mimeType }
  }
  const url = (asset as { url?: string }).url
  if (url && /^https?:\/\//.test(url)) {
    const res = await fetch(url)
    if (res.ok) {
      return { buffer: Buffer.from(await res.arrayBuffer()), mimeType }
    }
  }
  return null
}
