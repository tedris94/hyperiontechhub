import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, isAdminRole } from '@/lib/auth'
import { getUserIcmsMemberships } from '@/lib/icms/access'
import { getUserMemberships } from '@/lib/edusuite/tenant'
import type { IcmsTenantDoc } from '@/lib/icms/tenants'
import {
  getIcmsStandaloneTenantSlug,
  isIcmsStandalone,
} from '@/lib/icms/standalone'

function isSafeReturnTo(path: string): boolean {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return false
  if (path.includes('://')) return false
  const pathOnly = path.split('?')[0]
  if (pathOnly === '/login') return false
  return true
}

function tenantSlugFromMembership(tenant: unknown): string | null {
  if (tenant && typeof tenant === 'object' && 'slug' in tenant) {
    return String((tenant as IcmsTenantDoc).slug || '') || null
  }
  return null
}

function standaloneAdminPath(): string {
  return `/icms/admin/${getIcmsStandaloneTenantSlug()}`
}

/**
 * Resolves where a user should land after login.
 * Query: ?returnTo=/optional/path
 *
 * Standalone deploys never send users to Hyperion `/dashboard` (rewritten away).
 * Super-admin backdoor on a dedicated centre = ICMS tenant admin.
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const requested = req.nextUrl.searchParams.get('returnTo') || ''
  const isPlatform = isAdminRole(user.role)
  const standalone = isIcmsStandalone()

  if (standalone) {
    if (requested && isSafeReturnTo(requested)) {
      const pathOnly = requested.split('?')[0]
      // Payload /admin is optional; prefer ICMS admin after login on dedicated units.
      if (pathOnly === '/admin' || pathOnly.startsWith('/admin/')) {
        return NextResponse.json({ path: standaloneAdminPath(), reason: 'standalone_admin_backdoor' })
      }
      if (pathOnly === '/dashboard' || pathOnly.startsWith('/dashboard/')) {
        return NextResponse.json({ path: standaloneAdminPath(), reason: 'standalone_no_hub_dashboard' })
      }
      return NextResponse.json({ path: requested, reason: 'returnTo' })
    }
    return NextResponse.json({ path: standaloneAdminPath(), reason: 'standalone_default' })
  }

  if (requested && requested !== '/dashboard' && isSafeReturnTo(requested)) {
    return NextResponse.json({ path: requested, reason: 'returnTo' })
  }

  const eduMemberships = await getUserMemberships(user.id)
  const eduSlugs = eduMemberships
    .map((m) => (typeof m.school === 'object' && m.school && 'slug' in m.school ? String(m.school.slug || '') : ''))
    .filter(Boolean)
  if (!isPlatform && eduSlugs.length === 1) {
    return NextResponse.json({ path: `/edusuite/${eduSlugs[0]}`, reason: 'single_edusuite_membership' })
  }
  if (!isPlatform && eduSlugs.length > 1) {
    return NextResponse.json({ path: '/edusuite', reason: 'multiple_edusuite_memberships' })
  }

  const memberships = await getUserIcmsMemberships(user.id)

  const tenantSlugs = memberships
    .map((m) => tenantSlugFromMembership(m.tenant))
    .filter(Boolean) as string[]

  // Tenant-only members: skip Hyperion dashboard and open their ICMS admin
  if ((!isPlatform || user.role === 'tenant_member') && tenantSlugs.length === 1) {
    return NextResponse.json({
      path: `/icms/admin/${tenantSlugs[0]}`,
      reason: 'single_icms_membership',
    })
  }
  if ((!isPlatform || user.role === 'tenant_member') && tenantSlugs.length > 1) {
    return NextResponse.json({ path: '/icms', reason: 'multiple_icms_memberships' })
  }
  if (user.role === 'tenant_member') {
    return NextResponse.json({ path: '/icms', reason: 'tenant_member_hub' })
  }

  if (isPlatform) {
    return NextResponse.json({ path: '/dashboard', reason: 'platform_admin' })
  }

  return NextResponse.json({ path: '/dashboard', reason: 'default' })
}
