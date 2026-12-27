import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import {
  DEFAULT_ONBOARDING_TASKS,
  canManageHr,
  toEmployeeResponse,
  type EmployeeStatus,
  type EmploymentType,
} from '@/lib/hr'
import { notifyEmployeeWelcome, notifyHrOfNewHire } from '@/lib/hrEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrCreate, hrFind } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const payload = await getPayloadSingleton()
    const result = await hrFind(payload, {
      collection: 'employees',
      limit: 500,
      sort: '-createdAt',
      depth: 1,
    })
    return NextResponse.json(result.docs.map((doc) => toEmployeeResponse(doc as never)), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (e) {
    console.error('[admin/hr/employees GET]', e)
    return NextResponse.json({ error: 'Failed to load employees' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  if (!canManageHr(auth.user?.role, auth.capabilities)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as {
      fullName?: string
      email?: string
      phone?: string
      jobTitle?: string
      department?: string
      employmentType?: EmploymentType
      status?: EmployeeStatus
      startDate?: string
      workLocation?: string
      baseSalary?: number
      currency?: string
      bankName?: string
      bankAccount?: string
      bankCode?: string
      hourlyRate?: number | null
      notes?: string
      managerId?: number | string | null
      seedOnboarding?: boolean
    }

    const fullName = body.fullName?.trim()
    const email = body.email?.trim()
    const jobTitle = body.jobTitle?.trim()
    const department = body.department?.trim()
    const startDate = body.startDate?.trim()

    if (!fullName || !email || !jobTitle || !department || !startDate) {
      return NextResponse.json(
        { error: 'Name, email, job title, department, and start date are required.' },
        { status: 400 },
      )
    }

    const payload = await getPayloadSingleton()
    const created = await hrCreate(payload, {
      collection: 'employees',
      data: {
        fullName,
        email,
        phone: body.phone?.trim() || undefined,
        jobTitle,
        department,
        employmentType: body.employmentType || 'full_time',
        status: body.status || 'onboarding',
        startDate,
        workLocation: body.workLocation?.trim() || undefined,
        baseSalary: body.baseSalary ?? undefined,
        currency: body.currency?.trim() || 'NGN',
        bankName: body.bankName?.trim() || undefined,
        bankAccount: body.bankAccount?.trim() || undefined,
        bankCode: body.bankCode?.trim() || undefined,
        hourlyRate: body.hourlyRate ?? undefined,
        notes: body.notes?.trim() || undefined,
        manager: body.managerId || undefined,
        onboardingTasks:
          body.seedOnboarding === false
            ? []
            : DEFAULT_ONBOARDING_TASKS.map((t) => ({ title: t.title, completed: false })),
      },
      depth: 1,
    })

    const employee = toEmployeeResponse(created as never)

    void Promise.allSettled([
      notifyEmployeeWelcome({
        to: employee.email,
        fullName: employee.fullName,
        jobTitle: employee.jobTitle,
        department: employee.department,
        employeeCode: employee.employeeCode,
        startDate: employee.startDate,
      }),
      notifyHrOfNewHire({
        fullName: employee.fullName,
        email: employee.email,
        jobTitle: employee.jobTitle,
        department: employee.department,
        employeeCode: employee.employeeCode,
      }),
    ])

    return NextResponse.json(employee, { status: 201 })
  } catch (e) {
    console.error('[admin/hr/employees POST]', e)
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 })
  }
}
