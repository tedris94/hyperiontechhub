import type { Access, CollectionBeforeChangeHook, CollectionConfig, Field, PayloadRequest } from 'payload'

export const SCHOOL_ROLES = [
  'owner',
  'principal',
  'vice_principal',
  'teacher',
  'form_teacher',
  'exam_admin',
  'class_admin',
  'master_mistress',
  'accountant',
  'hr',
  'librarian',
  'transport',
  'hostel',
  'admission',
  'parent',
  'student',
  'alumni',
  'it_support',
] as const

export type SchoolRole = (typeof SCHOOL_ROLES)[number]

export function isPlatformAdmin(user: unknown): boolean {
  const role = (user as { role?: string } | null | undefined)?.role
  return role === 'super_admin' || role === 'admin'
}

export function schoolRelationField(required = true): Field {
  return {
    name: 'school',
    type: 'relationship',
    relationTo: 'schools',
    required,
    index: true,
  }
}

export async function membershipSchoolIds(req: PayloadRequest): Promise<Array<string | number>> {
  if (!req.user) return []
  const found = await req.payload.find({
    collection: 'school-memberships',
    where: {
      and: [{ user: { equals: req.user.id } }, { status: { equals: 'active' } }],
    },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  return found.docs
    .map((doc) => {
      const school = (doc as { school?: unknown }).school
      if (school && typeof school === 'object' && 'id' in school) {
        return (school as { id: string | number }).id
      }
      return school as string | number | undefined
    })
    .filter((id): id is string | number => id != null)
}

/** School-scoped Payload access. App APIs still enforce module roles. */
export const edusuiteAccess: Access = async ({ req }) => {
  if (!req.user) return false
  if (isPlatformAdmin(req.user)) return true
  const ids = await membershipSchoolIds(req)
  if (!ids.length) return false
  return { school: { in: ids } }
}

export const edusuiteAdminAccess: Access = async ({ req }) => {
  if (!req.user) return false
  if (isPlatformAdmin(req.user)) return true
  const ids = await membershipSchoolIds(req)
  if (!ids.length) return false
  return { id: { in: ids } }
}

export const membershipAccess: Access = async ({ req }) => {
  if (!req.user) return false
  if (isPlatformAdmin(req.user)) return true
  const ids = await membershipSchoolIds(req)
  if (!ids.length) return { user: { equals: req.user.id } }
  return {
    or: [{ user: { equals: req.user.id } }, { school: { in: ids } }],
  }
}

export const enforceSchoolOnWrite: CollectionBeforeChangeHook = async ({ data, req, originalDoc }) => {
  if (!req.user || isPlatformAdmin(req.user)) return data
  const ids = (await membershipSchoolIds(req)).map(String)
  const incoming = data?.school ?? (originalDoc as { school?: unknown } | undefined)?.school
  const schoolId =
    incoming && typeof incoming === 'object' && incoming !== null && 'id' in incoming
      ? String((incoming as { id: string | number }).id)
      : incoming != null
        ? String(incoming)
        : ''
  if (!schoolId || !ids.includes(schoolId)) {
    throw new Error('You cannot write records for this school.')
  }
  return data
}

export function makeSchoolScopedCollection(
  slug: string,
  label: string,
  extraFields: Field[],
  options?: { useAsTitle?: string; defaultColumns?: string[] },
): CollectionConfig {
  return {
    slug,
    labels: { singular: label, plural: label },
    admin: {
      useAsTitle: options?.useAsTitle || 'title',
      defaultColumns: options?.defaultColumns || ['title', 'school', 'updatedAt'],
      group: 'EduSuite',
    },
    access: {
      read: edusuiteAccess,
      create: edusuiteAccess,
      update: edusuiteAccess,
      delete: edusuiteAccess,
    },
    hooks: {
      beforeChange: [enforceSchoolOnWrite],
    },
    fields: [schoolRelationField(true), ...extraFields],
  }
}
