import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import { DEFAULT_ONBOARDING_TASKS, toEmployeeResponse } from '@/lib/hr'
import { notifyEmployeeWelcome, notifyHrOfNewHire } from '@/lib/hrEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrCreate, hrFind } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response

  try {
    const body = (await request.json()) as {
      applicationId?: number | string
      startDate?: string
      department?: string
      jobTitle?: string
      employmentType?: string
      workLocation?: string
    }

    if (!body.applicationId) {
      return NextResponse.json({ error: 'applicationId is required.' }, { status: 400 })
    }

    const applicationId = Number(body.applicationId)
    if (!Number.isFinite(applicationId)) {
      return NextResponse.json({ error: 'Invalid application id.' }, { status: 400 })
    }

    const payload = await getPayloadSingleton()
    const application = await payload.findByID({
      collection: 'applications',
      id: applicationId,
      depth: 1,
      overrideAccess: true,
    })

    const existing = await hrFind(payload, {
      collection: 'employees',
      where: { application: { equals: applicationId } },
      limit: 1,
    })
    if (existing.docs.length > 0) {
      return NextResponse.json(
        {
          error: 'An employee already exists for this application.',
          employee: toEmployeeResponse(existing.docs[0] as never),
        },
        { status: 409 },
      )
    }

    const jobTitle =
      body.jobTitle?.trim() ||
      (application.jobTitle as string) ||
      (typeof application.job === 'object' && application.job && 'title' in application.job
        ? String(application.job.title)
        : 'Team member')

    const startDate = body.startDate || new Date().toISOString()

    const created = await hrCreate(payload, {
      collection: 'employees',
      data: {
        fullName: application.fullName,
        email: application.email,
        phone: application.phone || undefined,
        jobTitle,
        department: body.department?.trim() || 'General',
        employmentType: body.employmentType || 'full_time',
        status: 'onboarding',
        startDate,
        application: applicationId,
        workLocation: body.workLocation?.trim() || undefined,
        onboardingTasks: DEFAULT_ONBOARDING_TASKS.map((t) => ({
          title: t.title,
          completed: false,
        })),
      },
      depth: 1,
    })

    // Mark application as offer if not already (hire path).
    const currentStatus = String(application.status || '')
    if (currentStatus !== 'offer' && currentStatus !== 'approved') {
      try {
        await payload.update({
          collection: 'applications',
          id: applicationId,
          data: { status: 'offer' },
          overrideAccess: true,
        })
      } catch (err) {
        console.warn('[hr/hire] could not set application status to offer', err)
      }
    }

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
    console.error('[admin/hr/employees/hire]', e)
    return NextResponse.json({ error: 'Failed to hire from application' }, { status: 500 })
  }
}
