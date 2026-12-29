import { randomUUID } from 'crypto'
import { cookies as nextCookies } from 'next/headers'
import { getFieldsToSign, jwtSign } from 'payload'
import type { User } from '@/payload-types'
import { PAYLOAD_TOKEN_COOKIE } from '@/constants/payload'
import { getPayloadSingleton } from '@/lib/payload'
import { getUserIcmsMemberships } from '@/lib/icms/access'
import { isAdminRole } from '@/lib/auth'
import type { IcmsTenantDoc } from '@/lib/icms/tenants'

export const IMPERSONATOR_COOKIE = 'payload-impersonator'

const COOKIE_BASE = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  secure: process.env.NODE_ENV === 'production',
}

export function authCookieOptions(maxAgeSeconds: number) {
  return { ...COOKIE_BASE, maxAge: maxAgeSeconds }
}

export function clearAuthCookieOptions() {
  return { ...COOKIE_BASE, maxAge: 0 }
}

type SignableUser = {
  id: string | number
  email: string
  fullName?: string | null
  role?: string | null
  _sid?: string | null
  sessions?: User['sessions']
  [key: string]: unknown
}

type UserSession = {
  id: string
  createdAt?: string | null
  expiresAt: string
}

function asSessions(value: unknown): UserSession[] {
  if (!Array.isArray(value)) return []
  return value
    .map((row) => {
      if (!row || typeof row !== 'object') return null
      const id = 'id' in row ? String((row as { id: unknown }).id || '') : ''
      const expiresAt =
        'expiresAt' in row ? String((row as { expiresAt: unknown }).expiresAt || '') : ''
      if (!id || !expiresAt) return null
      const createdAt =
        'createdAt' in row && (row as { createdAt?: unknown }).createdAt
          ? String((row as { createdAt: unknown }).createdAt)
          : null
      return { id, createdAt, expiresAt }
    })
    .filter((row): row is UserSession => Boolean(row))
}

/**
 * Mint a Payload JWT for a user (same shape as /api/users/login).
 * Payload rejects tokens that omit `sid` when sessions are enabled, so keep-alive
 * must reuse the current session id and extend its expiry.
 */
export async function signUserToken(
  user: SignableUser,
  sid?: string | null,
): Promise<{ token: string; exp: number }> {
  const payload = await getPayloadSingleton()
  const collection = payload.collections.users
  if (!collection?.config) {
    throw new Error('Users collection not available')
  }

  const tokenExpiration = collection.config.auth?.tokenExpiration || 30 * 60
  let sessionId =
    (typeof sid === 'string' && sid.trim()) ||
    (typeof user._sid === 'string' && user._sid.trim()) ||
    undefined

  if (collection.config.auth?.useSessions !== false) {
    const dbUser = (await payload.findByID({
      collection: 'users',
      id: user.id,
      depth: 0,
      overrideAccess: true,
    })) as User
    const now = new Date()
    const expiresAt = new Date(now.getTime() + tokenExpiration * 1000).toISOString()
    const sessions = asSessions(dbUser.sessions).filter((session) => new Date(session.expiresAt) > now)
    const existing = sessionId ? sessions.find((session) => session.id === sessionId) : undefined

    if (existing) {
      existing.expiresAt = expiresAt
    } else {
      sessionId = randomUUID()
      sessions.push({
        id: sessionId,
        createdAt: now.toISOString(),
        expiresAt,
      })
    }

    await payload.update({
      collection: 'users',
      id: user.id,
      data: { sessions },
      overrideAccess: true,
    })
  }

  const fieldsToSign = getFieldsToSign({
    collectionConfig: collection.config,
    email: user.email,
    user: user as never,
    sid: sessionId,
  })

  return jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration,
  })
}

export async function readCookie(name: string): Promise<string | undefined> {
  const jar = await nextCookies()
  return jar.get(name)?.value
}

/** Resolve destination after becoming this user (mirrors post-login-redirect). */
export async function resolveUserLandingPath(user: {
  id: string | number
  role?: string | null
}): Promise<string> {
  const isPlatform = isAdminRole(user.role || undefined)
  const memberships = await getUserIcmsMemberships(user.id)

  const tenantSlugs = memberships
    .map((m) => {
      const t = m.tenant
      if (t && typeof t === 'object' && 'slug' in t) {
        return String((t as IcmsTenantDoc).slug || '') || null
      }
      return null
    })
    .filter(Boolean) as string[]

  if ((!isPlatform || user.role === 'tenant_member') && tenantSlugs.length === 1) {
    return `/icms/admin/${tenantSlugs[0]}`
  }
  if ((!isPlatform || user.role === 'tenant_member') && tenantSlugs.length > 1) {
    return '/icms'
  }
  if (user.role === 'tenant_member') {
    return '/icms'
  }
  return '/dashboard'
}

export function canStartImpersonation(
  actor: Pick<User, 'id' | 'role'>,
  target: Pick<User, 'id' | 'role'>,
): { ok: true } | { ok: false; error: string } {
  if (!isAdminRole(actor.role)) {
    return { ok: false, error: 'Only Super Admin or Admin can impersonate users.' }
  }
  if (String(actor.id) === String(target.id)) {
    return { ok: false, error: 'You cannot impersonate yourself.' }
  }
  if (target.role === 'super_admin') {
    return { ok: false, error: 'Cannot impersonate a Super Admin.' }
  }
  if (actor.role === 'admin' && target.role === 'admin') {
    return { ok: false, error: 'Admins cannot impersonate other Admins.' }
  }
  return { ok: true }
}
