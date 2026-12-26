import { createHash, randomBytes } from 'crypto'
import type { Payload } from 'payload'
import type { TenantContext } from '@/lib/idstudio/tenant/context'

export async function writeAuditLog(
  ctx: Pick<TenantContext, 'payload' | 'userId' | 'organizationId'>,
  input: {
    action: string
    resource?: string
    resourceId?: string
    ip?: string
    metadata?: Record<string, unknown>
  },
) {
  await ctx.payload.create({
    collection: 'idstudio-audit-logs',
    data: {
      organization: asRelId(ctx.organizationId),
      actor: asRelId(ctx.userId),
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId,
      ip: input.ip,
      metadata: input.metadata ?? {},
    },
    overrideAccess: true,
  })
}

export function generateVerificationToken(): string {
  return randomBytes(32).toString('base64url')
}

export function generateCardNumber(orgSlug: string): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const suffix = randomBytes(3).toString('hex').toUpperCase()
  return `${orgSlug.slice(0, 8).toUpperCase()}-CARD-${stamp}-${suffix}`
}

export function hashApiKey(raw: string): string {
  return createHash('sha256').update(raw).digest('hex')
}

export function generateApiKey(): { raw: string; hash: string; prefix: string } {
  const raw = `hid_${randomBytes(24).toString('base64url')}`
  return { raw, hash: hashApiKey(raw), prefix: raw.slice(0, 10) }
}

export async function orgWhere(organizationId: string) {
  return { organization: { equals: organizationId } }
}

export type Rel = string | number | { id: string | number } | null | undefined

export function toId(value: Rel | unknown): string | null {
  if (value == null) return null
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return String((value as { id: string | number }).id)
  }
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  return null
}

/** Payload Postgres relationship fields reject string IDs; coerce numeric IDs to numbers. */
export function asRelId(value: unknown): number | string | undefined {
  const id = toId(value)
  if (!id) return undefined
  return /^\d+$/.test(id) ? Number(id) : id
}

export async function findOrgOwnedById(
  payload: Payload,
  collection: string,
  id: string,
  organizationId: string,
) {
  const doc = await payload.findByID({
    collection: collection as never,
    id,
    depth: 0,
    overrideAccess: true,
  })
  if (!doc) return null
  const orgId = toId((doc as { organization?: Rel }).organization)
  if (orgId !== String(organizationId)) return null
  return doc
}

/** Pure tenant check for unit tests (no Payload import). */
export function assertSameOrganizationHelper(
  resourceOrgId: string | null | undefined,
  organizationId: string,
) {
  if (!resourceOrgId || String(resourceOrgId) !== String(organizationId)) {
    const err = new Error('Resource not found')
    ;(err as Error & { status: number; code: string }).status = 404
    ;(err as Error & { status: number; code: string }).code = 'TENANT_ISOLATION'
    throw err
  }
}
