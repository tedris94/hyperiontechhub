import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { SCHOOL_ROLES } from '@/collections/edusuite/shared'
import { canManageSchoolSettings } from '@/lib/edusuite/access'
import { requireModule, requireSchoolAccess } from '@/lib/edusuite/guard'

export async function GET(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  const schoolSlug = req.nextUrl.searchParams.get('schoolSlug') || ''
  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  const denied = requireModule(gate, 'roles')
  if (denied) return denied

  const payload = await getPayloadSingleton()
  const memberships = await payload.find({
    collection: 'school-memberships',
    where: { school: { equals: gate.school.id } },
    limit: 500,
    depth: 1,
    overrideAccess: true,
  })
  return NextResponse.json({
    memberships: memberships.docs,
    roles: SCHOOL_ROLES,
    capabilities: gate.school.roleCapabilities || {},
  })
}

export async function POST(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  const body = await req.json()
  const schoolSlug = String(body.schoolSlug || '')
  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  if (!canManageSchoolSettings(gate.isAdmin, gate.role) && gate.role !== 'owner') {
    return NextResponse.json({ error: 'Only owners and principals can manage roles.' }, { status: 403 })
  }

  const payload = await getPayloadSingleton()
  if (body.capabilities) {
    const school = await payload.update({
      collection: 'schools',
      id: gate.school.id,
      data: { roleCapabilities: body.capabilities },
      overrideAccess: true,
    })
    return NextResponse.json({ school })
  }

  const email = String(body.email || '').trim().toLowerCase()
  const schoolRole = String(body.schoolRole || '')
  if (!email || !SCHOOL_ROLES.includes(schoolRole as (typeof SCHOOL_ROLES)[number])) {
    return NextResponse.json({ error: 'Email and a valid school role are required.' }, { status: 400 })
  }

  let memberUser = (
    await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]

  if (!memberUser) {
    memberUser = await payload.create({
      collection: 'users',
      data: {
        email,
        password: String(body.password || `Edu${Math.random().toString(36).slice(2, 10)}!`),
        role: 'tenant_member',
        fullName: String(body.name || email),
      } as never,
      overrideAccess: true,
    })
  }

  const existing = await payload.find({
    collection: 'school-memberships',
    where: {
      and: [{ user: { equals: memberUser.id } }, { school: { equals: gate.school.id } }],
    },
    limit: 1,
    overrideAccess: true,
  })

  const data = {
    user: memberUser.id,
    school: gate.school.id,
    schoolRole,
    status: 'active' as const,
  }
  const membership =
    existing.totalDocs > 0
      ? await payload.update({
          collection: 'school-memberships',
          id: existing.docs[0].id,
          data: data as never,
          overrideAccess: true,
        })
      : await payload.create({
          collection: 'school-memberships',
          data: data as never,
          overrideAccess: true,
        })

  return NextResponse.json({ membership })
}
