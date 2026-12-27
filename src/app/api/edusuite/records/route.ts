import { NextRequest, NextResponse } from 'next/server'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { getCurrentUser } from '@/lib/auth'
import { isPlatformAdmin } from '@/collections/edusuite/shared'
import { resolveTenantAccess } from '@/lib/edusuite/tenant'
import { requireModule, requireSchoolAccess } from '@/lib/edusuite/guard'
import { roleCanAccessModule } from '@/lib/edusuite/nav'

const ALLOWED = new Set([
  'edu-students',
  'edu-classes',
  'edu-subjects',
  'edu-groups',
  'edu-staff',
  'edu-attendance',
  'edu-exams',
  'edu-marks',
  'edu-results',
  'edu-exam-results',
  'edu-class-teachers',
  'edu-fee-structures',
  'edu-invoices',
  'edu-fee-waivers',
  'edu-notices',
  'edu-library-books',
  'edu-library-issues',
  'edu-transport-routes',
  'edu-hostel-rooms',
  'edu-inventory-items',
  'edu-documents',
  'edu-events',
  'edu-alumni',
  'edu-learning-materials',
  'edu-payment-blacklist',
  'edu-delivery-logs',
  'schools',
  'school-memberships',
])

const COLLECTION_MODULE: Record<string, string> = {
  'edu-students': 'students',
  'edu-classes': 'classes',
  'edu-subjects': 'subjects',
  'edu-groups': 'management',
  'edu-staff': 'staff',
  'edu-attendance': 'attendance',
  'edu-exams': 'exams',
  'edu-marks': 'marks',
  'edu-results': 'results',
  'edu-exam-results': 'results',
  'edu-class-teachers': 'management',
  'edu-fee-structures': 'fees',
  'edu-invoices': 'invoices',
  'edu-fee-waivers': 'waivers',
  'edu-notices': 'notices',
  'edu-library-books': 'library',
  'edu-library-issues': 'library',
  'edu-transport-routes': 'transport',
  'edu-hostel-rooms': 'hostel',
  'edu-inventory-items': 'inventory',
  'edu-documents': 'documents',
  'edu-events': 'events',
  'edu-alumni': 'alumni',
  'edu-learning-materials': 'lms',
  'edu-payment-blacklist': 'blacklist',
  'edu-delivery-logs': 'emailer',
  'school-memberships': 'roles',
}

function schoolIdOf(value: unknown): string {
  if (value && typeof value === 'object' && 'id' in value) {
    return String((value as { id: string | number }).id)
  }
  return value == null ? '' : String(value)
}

export async function GET(req: NextRequest) {
  if (!isPayloadEnabled()) {
    return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  }
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const collection = req.nextUrl.searchParams.get('collection') || ''
  let schoolId = req.nextUrl.searchParams.get('schoolId')
  const schoolSlug = req.nextUrl.searchParams.get('schoolSlug') || ''
  if (!ALLOWED.has(collection)) {
    return NextResponse.json({ error: 'Invalid collection' }, { status: 400 })
  }

  if (collection === 'schools') {
    if (!isPlatformAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  } else {
    if (!schoolSlug && !schoolId && !isPlatformAdmin(user)) {
      return NextResponse.json({ error: 'schoolId or schoolSlug required' }, { status: 400 })
    }
    if (schoolSlug) {
      const gate = await requireSchoolAccess(user, schoolSlug)
      if (gate instanceof NextResponse) return gate
      const moduleId = COLLECTION_MODULE[collection]
      if (moduleId) {
        const denied = requireModule(gate, moduleId)
        if (denied && collection !== 'edu-classes' && collection !== 'edu-subjects') return denied
        if (
          denied &&
          !roleCanAccessModule(gate.role, 'marks') &&
          !roleCanAccessModule(gate.role, 'management')
        ) {
          return denied
        }
      }
      if (schoolId && String(gate.school.id) !== String(schoolId)) {
        return NextResponse.json({ error: 'School mismatch' }, { status: 403 })
      }
      schoolId = String(gate.school.id)
    } else if (schoolId && !isPlatformAdmin(user)) {
      const payload = await getPayloadSingleton()
      const school = await payload.findByID({
        collection: 'schools',
        id: schoolId,
        depth: 0,
        overrideAccess: true,
      })
      const slug = String((school as { slug?: string }).slug || '')
      const access = slug ? await resolveTenantAccess(user, slug) : null
      if (!access) return NextResponse.json({ error: 'Forbidden for this school' }, { status: 403 })
    }
  }

  const payload = await getPayloadSingleton()
  const where =
    collection === 'schools' || !schoolId
      ? undefined
      : { school: { equals: isNaN(Number(schoolId)) ? schoolId : Number(schoolId) } }

  const result = await payload.find({
    collection: collection as 'edu-students',
    where,
    limit: 1000,
    sort: '-updatedAt',
    depth: 0,
    overrideAccess: true,
    user,
  })

  const docs =
    collection === 'schools'
      ? result.docs.map((doc) => {
          const safe = { ...(doc as unknown as Record<string, unknown>) }
          const emailer = { ...((safe.emailer as Record<string, unknown>) || {}) }
          const whatsapp = { ...((safe.whatsapp as Record<string, unknown>) || {}) }
          delete emailer.brevoApiKey
          delete whatsapp.accessToken
          safe.emailer = emailer
          safe.whatsapp = whatsapp
          return safe
        })
      : result.docs

  return NextResponse.json({ docs })
}

export async function POST(req: NextRequest) {
  if (!isPayloadEnabled()) {
    return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  }
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const collection = String(body.collection || '')
  const schoolSlug = body.schoolSlug ? String(body.schoolSlug) : ''
  const data = { ...(body.data as Record<string, unknown>) }

  if (!ALLOWED.has(collection)) {
    return NextResponse.json({ error: 'Invalid collection' }, { status: 400 })
  }

  if (collection === 'schools') {
    if (!isPlatformAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  } else if (schoolSlug) {
    const gate = await requireSchoolAccess(user, schoolSlug)
    if (gate instanceof NextResponse) return gate
    const moduleId = COLLECTION_MODULE[collection]
    if (moduleId) {
      const denied = requireModule(gate, moduleId)
      if (denied) return denied
    }
    data.school = gate.school.id
  } else if (!isPlatformAdmin(user)) {
    return NextResponse.json({ error: 'schoolSlug required' }, { status: 400 })
  }

  const payload = await getPayloadSingleton()
  const doc = await payload.create({
    collection: collection as 'edu-students',
    data: data as never,
    user,
    overrideAccess: true,
  })

  if (collection === 'schools' && doc?.id && user.id) {
    const existing = await payload.find({
      collection: 'school-memberships',
      where: {
        and: [{ user: { equals: user.id } }, { school: { equals: doc.id } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.totalDocs === 0) {
      await payload.create({
        collection: 'school-memberships',
        data: {
          user: user.id,
          school: doc.id,
          schoolRole: 'owner',
          status: 'active',
        },
        overrideAccess: true,
      })
    }
  }

  return NextResponse.json({ doc })
}

export async function PATCH(req: NextRequest) {
  if (!isPayloadEnabled()) {
    return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  }
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const collection = String(body.collection || '')
  const id = body.id
  const schoolSlug = body.schoolSlug ? String(body.schoolSlug) : ''
  const data = { ...(body.data as Record<string, unknown>) }
  delete data.school

  if (!ALLOWED.has(collection) || id == null) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const payload = await getPayloadSingleton()
  if (schoolSlug) {
    const gate = await requireSchoolAccess(user, schoolSlug)
    if (gate instanceof NextResponse) return gate
    const moduleId = COLLECTION_MODULE[collection]
    if (moduleId) {
      const denied = requireModule(gate, moduleId)
      if (denied) return denied
    }
    const existing = await payload.findByID({
      collection: collection as 'edu-students',
      id,
      depth: 0,
      overrideAccess: true,
    })
    if (collection !== 'schools' && schoolIdOf((existing as { school?: unknown }).school) !== String(gate.school.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  } else if (!isPlatformAdmin(user)) {
    return NextResponse.json({ error: 'schoolSlug required' }, { status: 400 })
  }

  const doc = await payload.update({
    collection: collection as 'edu-students',
    id,
    data: data as never,
    user,
    overrideAccess: true,
  })
  return NextResponse.json({ doc })
}

export async function DELETE(req: NextRequest) {
  if (!isPayloadEnabled()) {
    return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  }
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const collection = String(body.collection || '')
  const id = body.id
  const schoolSlug = body.schoolSlug ? String(body.schoolSlug) : ''
  if (!ALLOWED.has(collection) || id == null) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const payload = await getPayloadSingleton()
  if (schoolSlug) {
    const gate = await requireSchoolAccess(user, schoolSlug)
    if (gate instanceof NextResponse) return gate
    const moduleId = COLLECTION_MODULE[collection]
    if (moduleId) {
      const denied = requireModule(gate, moduleId)
      if (denied) return denied
    }
    const existing = await payload.findByID({
      collection: collection as 'edu-students',
      id,
      depth: 0,
      overrideAccess: true,
    })
    if (existing && collection !== 'schools') {
      if (schoolIdOf((existing as { school?: unknown }).school) !== String(gate.school.id)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }
    await payload.delete({
      collection: collection as 'edu-students',
      id,
      user,
      overrideAccess: true,
    })
    return NextResponse.json({ ok: true })
  }

  if (!isPlatformAdmin(user)) {
    return NextResponse.json({ error: 'schoolSlug required' }, { status: 400 })
  }

  await payload.delete({
    collection: collection as 'edu-students',
    id,
    user,
    overrideAccess: true,
  })
  return NextResponse.json({ ok: true })
}
