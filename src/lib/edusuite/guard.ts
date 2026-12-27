import { NextResponse } from 'next/server'
import type { SchoolRole } from '@/collections/edusuite/shared'
import { roleCanAccessModule } from '@/lib/edusuite/nav'
import { resolveTenantAccess, type MembershipDoc, type SchoolDoc } from '@/lib/edusuite/tenant'

export type TenantGate = {
  school: SchoolDoc
  membership: MembershipDoc | null
  isAdmin: boolean
  role: SchoolRole | null
}

export async function requireSchoolAccess(
  user: { id?: unknown; role?: string } | null | undefined,
  schoolSlug: string,
): Promise<TenantGate | NextResponse> {
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const access = await resolveTenantAccess(user, schoolSlug)
  if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  return {
    school: access.school,
    membership: access.membership,
    isAdmin: access.isAdmin,
    role: (access.membership?.schoolRole as SchoolRole | undefined) || null,
  }
}

export function requireModule(
  gate: TenantGate,
  moduleId: string,
): NextResponse | null {
  if (gate.isAdmin) return null
  const overrides = (gate.school.roleCapabilities || null) as Record<string, string[]> | null
  if (!roleCanAccessModule(gate.role, moduleId, overrides)) {
    return NextResponse.json({ error: 'Your school role cannot open this module.' }, { status: 403 })
  }
  return null
}

export function isStaffRole(role: SchoolRole | null, isAdmin: boolean): boolean {
  if (isAdmin) return true
  return Boolean(role && role !== 'parent' && role !== 'student' && role !== 'alumni')
}

export function isParentLike(role: SchoolRole | null): boolean {
  return role === 'parent' || role === 'student'
}
