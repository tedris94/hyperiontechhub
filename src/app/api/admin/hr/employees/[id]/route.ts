import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import {
  toEmployeeResponse,
  type EmployeeStatus,
  type EmploymentType,
  type OnboardingTask,
} from '@/lib/hr'
import { getPayloadSingleton } from '@/lib/payload'
import { hrDelete, hrFindByID, hrUpdate } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function parseId(raw: string): number | string {
  const n = Number(raw)
  return Number.isFinite(n) ? n : raw
}

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(request: Request, { params }: RouteContext) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    const payload = await getPayloadSingleton()
    const doc = await hrFindByID(payload, {
      collection: 'employees',
      id: parseId(id),
      depth: 1,
    })
    return NextResponse.json(toEmployeeResponse(doc as never))
  } catch (e) {
    console.error('[admin/hr/employees GET id]', e)
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 })
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    const body = (await request.json()) as {
      fullName?: string
      email?: string
      phone?: string
      jobTitle?: string
      department?: string
      employmentType?: EmploymentType
      status?: EmployeeStatus
      startDate?: string
      endDate?: string | null
      workLocation?: string
      baseSalary?: number
      currency?: string
      bankName?: string
      bankAccount?: string
      bankCode?: string
      hourlyRate?: number | null
      notes?: string
      managerId?: number | string | null
      onboardingTasks?: OnboardingTask[]
    }

    const data: Record<string, unknown> = {}
    if (body.fullName !== undefined) data.fullName = body.fullName.trim()
    if (body.email !== undefined) data.email = body.email.trim()
    if (body.phone !== undefined) data.phone = body.phone.trim()
    if (body.jobTitle !== undefined) data.jobTitle = body.jobTitle.trim()
    if (body.department !== undefined) data.department = body.department.trim()
    if (body.employmentType !== undefined) data.employmentType = body.employmentType
    if (body.status !== undefined) data.status = body.status
    if (body.startDate !== undefined) data.startDate = body.startDate
    if (body.endDate !== undefined) data.endDate = body.endDate
    if (body.workLocation !== undefined) data.workLocation = body.workLocation.trim()
    if (body.baseSalary !== undefined) data.baseSalary = body.baseSalary
    if (body.currency !== undefined) data.currency = body.currency.trim()
    if (body.bankName !== undefined) data.bankName = body.bankName.trim()
    if (body.bankAccount !== undefined) data.bankAccount = body.bankAccount.trim()
    if (body.bankCode !== undefined) data.bankCode = body.bankCode.trim()
    if (body.hourlyRate !== undefined) data.hourlyRate = body.hourlyRate
    if (body.notes !== undefined) data.notes = body.notes.trim()
    if (body.managerId !== undefined) data.manager = body.managerId || null
    if (body.onboardingTasks !== undefined) {
      data.onboardingTasks = body.onboardingTasks.map((t) => ({
        title: t.title,
        dueDate: t.dueDate || undefined,
        completed: Boolean(t.completed),
        completedAt: t.completed
          ? t.completedAt || new Date().toISOString()
          : null,
        id: t.id || undefined,
      }))
    }

    const payload = await getPayloadSingleton()
    const updated = await hrUpdate(payload, {
      collection: 'employees',
      id: parseId(id),
      data,
      depth: 1,
    })
    return NextResponse.json(toEmployeeResponse(updated as never))
  } catch (e) {
    console.error('[admin/hr/employees PUT]', e)
    return NextResponse.json({ error: 'Failed to update employee' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  if (auth.user?.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only super admin can delete employees.' }, { status: 403 })
  }
  try {
    const { id } = await params
    const payload = await getPayloadSingleton()
    await hrDelete(payload, { collection: 'employees', id: parseId(id) })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[admin/hr/employees DELETE]', e)
    return NextResponse.json({ error: 'Failed to delete employee' }, { status: 500 })
  }
}
