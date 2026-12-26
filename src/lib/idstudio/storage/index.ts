import { mkdir, readFile, writeFile } from 'fs/promises'
import path from 'path'
import { randomBytes } from 'crypto'
import { getStoragePrefix } from '@/lib/idstudio/config/env'

export interface StoredObject {
  storageKey: string
  url?: string
  mimeType: string
  size: number
}

export interface ObjectStorage {
  put(input: {
    organizationId: string
    kind: string
    buffer: Buffer
    mimeType: string
    extension: string
  }): Promise<StoredObject>
  get(storageKey: string): Promise<Buffer | null>
  getSignedUrl?(storageKey: string, expiresInSeconds?: number): Promise<string>
}

export function getStorageRoot(): string {
  return process.env.IDSTUDIO_STORAGE_DIR || path.join(process.cwd(), 'storage')
}

function safeKey(storageKey: string): string {
  const normalized = storageKey.replace(/\\/g, '/').replace(/^\/+/, '')
  if (!normalized || normalized.includes('..')) {
    throw new Error('Invalid storage key')
  }
  return normalized
}

export function assetPublicPath(assetId: string | number): string {
  return `/api/idstudio/v1/assets/${assetId}`
}

/** Local disk storage with optional S3/Supabase upload. */
export class LocalObjectStorage implements ObjectStorage {
  async put(input: {
    organizationId: string
    kind: string
    buffer: Buffer
    mimeType: string
    extension: string
  }): Promise<StoredObject> {
    const key = `${getStoragePrefix()}/${input.organizationId}/${input.kind}/${randomBytes(16).toString('hex')}.${input.extension}`

    if (process.env.S3_ENDPOINT && process.env.S3_BUCKET) {
      try {
        const { putS3Object } = await import('./s3')
        const url = await putS3Object(key, input.buffer, input.mimeType)
        if (url) {
          return { storageKey: key, url, mimeType: input.mimeType, size: input.buffer.length }
        }
      } catch (e) {
        console.warn('[idstudio.storage] S3 put failed, writing locally', e)
      }
    }

    try {
      const dest = path.join(getStorageRoot(), safeKey(key))
      await mkdir(path.dirname(dest), { recursive: true })
      await writeFile(dest, input.buffer)
    } catch (e) {
      // Serverless hosts often have a read-only filesystem. Bytes are also
      // persisted on the asset row so downloads still work.
      console.warn('[idstudio.storage] local write skipped', e)
    }
    return {
      storageKey: key,
      mimeType: input.mimeType,
      size: input.buffer.length,
    }
  }

  async get(storageKey: string): Promise<Buffer | null> {
    try {
      const dest = path.join(getStorageRoot(), safeKey(storageKey))
      return await readFile(dest)
    } catch {
      return null
    }
  }
}

let singleton: ObjectStorage | null = null

export function getObjectStorage(): ObjectStorage {
  if (!singleton) singleton = new LocalObjectStorage()
  return singleton
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])

export function validateImageUpload(input: {
  mimeType: string
  size: number
  filename?: string
}): { ok: true; extension: string } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_MIME.has(input.mimeType)) {
    return { ok: false, error: 'Only JPEG, PNG, and WebP images are allowed' }
  }
  if (input.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'File exceeds 5MB limit' }
  }
  if (input.filename && /[\\/]|\.\./.test(input.filename)) {
    return { ok: false, error: 'Invalid filename' }
  }
  const extension = input.mimeType === 'image/png' ? 'png' : input.mimeType === 'image/webp' ? 'webp' : 'jpg'
  return { ok: true, extension }
}
