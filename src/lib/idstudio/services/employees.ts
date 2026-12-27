import type { TenantContext } from '@/lib/idstudio/tenant/context'
import { IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { writeAuditLog, findOrgOwnedById, asRelId } from '@/lib/idstudio/services/audit'
import { parseEmployeeCreate } from '@/lib/idstudio/schemas'
import { enforceEmployeeLimit } from '@/lib/idstudio/services/usage'
import { parseCsv } from '@/lib/idstudio/services/csv'
import { notDeletedWhere } from '@/lib/idstudio/query'
import { parseCustomFieldDefs } from '@/lib/idstudio/customFields'

export { parseCsv }

export async function listEmployees(
  ctx: TenantContext,
  opts: { page?: number; limit?: number; q?: string; status?: string } = {},
) {
  const page = opts.page ?? 1
  const limit = Math.min(opts.limit ?? 25, 100)
  const and: Record<string, unknown>[] = [
    { organization: { equals: ctx.organizationId } },
    notDeletedWhere(),
  ]
  if (opts.status) and.push({ status: { equals: opts.status } })
  if (opts.q) {
    and.push({
      or: [
        { displayName: { contains: opts.q } },
        { employeeNumber: { contains: opts.q } },
        { email: { contains: opts.q } },
        { jobTitle: { contains: opts.q } },
        { phone: { contains: opts.q } },
      ],
    })
  }
  return ctx.payload.find({
    collection: 'idstudio-employees',
    where: { and } as never,
    page,
    limit,
    sort: '-updatedAt',
    depth: 1,
    overrideAccess: true,
  })
}

export async function getEmployee(ctx: TenantContext, id: string) {
  const doc = await findOrgOwnedById(ctx.payload, 'idstudio-employees', id, ctx.organizationId)
  if (!doc || (doc as { deletedAt?: string }).deletedAt) {
    throw new IdStudioAuthError('Employee not found', 404, 'NOT_FOUND')
  }
  return doc
}

export async function createEmployee(ctx: TenantContext, body: unknown) {
  const parsed = parseEmployeeCreate(body)
  if (!parsed.ok) throw new IdStudioAuthError(parsed.error, 400, 'VALIDATION')
  await enforceEmployeeLimit(ctx)
  const data = parsed.data
  const displayName = [data.firstName, data.middleName, data.lastName].filter(Boolean).join(' ')
  const created = await ctx.payload.create({
    collection: 'idstudio-employees',
    data: {
      organization: asRelId(ctx.organizationId),
      employeeNumber: data.employeeNumber,
      firstName: data.firstName,
      middleName: data.middleName,
      lastName: data.lastName,
      displayName,
      email: data.email,
      phone: data.phone,
      jobTitle: data.jobTitle,
      employmentType: data.employmentType || 'FULL_TIME',
      dateJoined: data.dateJoined,
      address: data.address,
      emergencyContact: data.emergencyContact,
      department: asRelId(data.departmentId),
      branch: asRelId(data.branchId),
      customFields: data.customFields || {},
      status: 'ACTIVE',
    },
    overrideAccess: true,
  })
  await writeAuditLog(ctx, {
    action: 'EMPLOYEE_CREATED',
    resource: 'employee',
    resourceId: String(created.id),
  })
  return created
}

export async function updateEmployee(ctx: TenantContext, id: string, body: Record<string, unknown>) {
  await getEmployee(ctx, id)
  const patch: Record<string, unknown> = {}
  for (const key of [
    'firstName',
    'middleName',
    'lastName',
    'email',
    'phone',
    'jobTitle',
    'employmentType',
    'dateJoined',
    'address',
    'emergencyContact',
    'status',
    'photo',
    'photoUrl',
    'customFields',
    'employeeNumber',
    'holderSignature',
    'holderSignatureUrl',
  ]) {
    if (key in body) patch[key] = body[key]
  }
  if (body.departmentId !== undefined) patch.department = asRelId(body.departmentId)
  if (body.branchId !== undefined) patch.branch = asRelId(body.branchId)
  if (body.photo !== undefined) patch.photo = asRelId(body.photo)
  if (patch.firstName || patch.lastName || patch.middleName) {
    const current = await getEmployee(ctx, id)
    const firstName = (patch.firstName as string) || (current as { firstName: string }).firstName
    const middleName =
      (patch.middleName as string | undefined) ?? (current as { middleName?: string }).middleName
    const lastName = (patch.lastName as string) || (current as { lastName: string }).lastName
    patch.displayName = [firstName, middleName, lastName].filter(Boolean).join(' ')
  }
  const updated = await ctx.payload.update({
    collection: 'idstudio-employees',
    id,
    data: patch,
    overrideAccess: true,
  })
  await writeAuditLog(ctx, { action: 'EMPLOYEE_UPDATED', resource: 'employee', resourceId: id })
  return updated
}

export async function deleteEmployee(ctx: TenantContext, id: string) {
  await getEmployee(ctx, id)
  const updated = await ctx.payload.update({
    collection: 'idstudio-employees',
    id,
    data: { deletedAt: new Date().toISOString(), status: 'ARCHIVED' },
    overrideAccess: true,
  })
  await writeAuditLog(ctx, { action: 'EMPLOYEE_DELETED', resource: 'employee', resourceId: id })
  return updated
}

export async function importEmployeesCsv(
  ctx: TenantContext,
  csvText: string,
  mapping: Record<string, string>,
) {
  const { headers, rows } = parseCsv(csvText)
  if (!headers.length) throw new IdStudioAuthError('Empty CSV', 400, 'VALIDATION')
  const org = await ctx.payload.findByID({
    collection: 'idstudio-organizations',
    id: ctx.organizationId,
    overrideAccess: true,
  })
  const customDefs = parseCustomFieldDefs((org as { customFieldDefs?: unknown }).customFieldDefs)
  const errors: { row: number; error: string }[] = []
  const preview: Array<Record<string, unknown>> = []
  const fieldIndex = (field: string) => {
    const col = mapping[field]
    if (!col) return -1
    return headers.indexOf(col.toLowerCase())
  }
  rows.forEach((row, i) => {
    const get = (field: string) => {
      const idx = fieldIndex(field)
      return idx >= 0 ? row[idx] || '' : ''
    }
    const employeeNumber = get('employeeNumber')
    const firstName = get('firstName')
    const lastName = get('lastName')
    if (!employeeNumber || !firstName || !lastName) {
      errors.push({ row: i + 2, error: 'employeeNumber, firstName, lastName required' })
      return
    }
    const customFields: Record<string, string> = {}
    for (const def of customDefs) {
      const idx = headers.indexOf(def.key) >= 0 ? headers.indexOf(def.key) : headers.indexOf(def.label.toLowerCase())
      if (idx >= 0) customFields[def.key] = row[idx] || ''
    }
    preview.push({
      employeeNumber,
      firstName,
      lastName,
      email: get('email'),
      phone: get('phone'),
      jobTitle: get('jobTitle'),
      middleName: get('middleName'),
      address: get('address'),
      emergencyContact: get('emergencyContact'),
      customFields,
    })
  })
  if (errors.length) {
    return { ok: false as const, errors, preview }
  }
  const createdIds: string[] = []
  for (const row of preview) {
    await enforceEmployeeLimit(ctx)
    const doc = await createEmployee(ctx, row)
    createdIds.push(String(doc.id))
  }
  await writeAuditLog(ctx, {
    action: 'EMPLOYEE_IMPORTED',
    resource: 'employee',
    metadata: { count: createdIds.length },
  })
  return { ok: true as const, createdIds, count: createdIds.length }
}
