import type { Payload } from 'payload'
import { getCurrentUser } from '@/lib/auth'
import { isParentLike, requireModule, requireSchoolAccess } from '@/lib/edusuite/guard'
import { isPlatformAdmin } from '@/collections/edusuite/shared'

export async function loadVisibleResult(opts: {
  schoolSlug: string
  resultId: string
  payload: Payload
}) {
  const user = await getCurrentUser()
  const gate = await requireSchoolAccess(user, opts.schoolSlug)
  if (gate instanceof Response) return { error: gate }
  const denied = requireModule(gate, 'results')
  if (denied && !gate.isAdmin) {
    const parentDenied = requireModule(gate, 'parent')
    if (parentDenied) return { error: denied }
  }

  const result = await opts.payload.findByID({
    collection: 'edu-results',
    id: opts.resultId,
    depth: 0,
    overrideAccess: true,
  })
  if (!result || String((result as { school?: unknown }).school) !== String(gate.school.id)) {
    return { error: new Response('Not found', { status: 404 }) }
  }

  const published = Boolean((result as { published?: boolean }).published)
  if (!published && !gate.isAdmin && isParentLike(gate.role)) {
    return { error: new Response('Not found', { status: 404 }) }
  }

  if (isParentLike(gate.role) && user?.id) {
    const studentId = (result as { student?: unknown }).student
    const sid =
      studentId && typeof studentId === 'object' && 'id' in studentId
        ? (studentId as { id: string | number }).id
        : studentId
    const children = await opts.payload.find({
      collection: 'edu-students',
      where: {
        and: [
          { school: { equals: gate.school.id } },
          {
            or: [
              { parentUser: { equals: user.id } },
              { user: { equals: user.id } },
              ...(user.email ? [{ guardianEmail: { equals: user.email } }] : []),
            ],
          },
        ],
      },
      limit: 50,
      overrideAccess: true,
    })
    const allowed = children.docs.some((c) => String(c.id) === String(sid))
    if (!allowed && !isPlatformAdmin(user)) {
      return { error: new Response('Forbidden', { status: 403 }) }
    }
  }

  return { gate, result, user }
}
