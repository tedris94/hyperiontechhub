import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import { toLeaveResponse, type LeaveType } from '@/lib/hr'
import { notifyHrOfLeaveRequest, notifyLeaveSubmitted } from '@/lib/hrEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrCreate, hrFind, hrFindByID } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const payload = await getPayloadSingleton()
    const result = await hrFind(payload, {
      collection: 'leave-requests',
      limit: 500,
      sort: '-createdAt',
      depth: 1,
    })
    return NextResponse.json(result.docs.map((doc) => toLeaveResponse(doc as never)), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (e) {
    console.error('[admin/hr/leave GET]', e)
    return NextResponse.json({ error: 'Failed to load leave requests' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response

  try {
    const body = (await request.json()) as {
      employeeId?: number | string
      leaveType?: LeaveType
      startDate?: string
      endDate?: string
      reason?: string
    }

    if (!body.employeeId || !body.startDate || !body.endDate) {
      return NextResponse.json(
        { error: 'Employee, start date, and end date are required.' },
        { status: 400 },
      )
    }

    const payload = await getPayloadSingleton()
    const employee = await hrFindByID(payload, {
      collection: 'employees',
      id: body.employeeId,
      depth: 0,
    })

    const created = await hrCreate(payload, {
      collection: 'leave-requests',
      data: {
        employee: body.employeeId,
        leaveType: body.leaveType || 'annual',
        startDate: body.startDate,
        endDate: body.endDate,
        reason: body.reason?.trim() || undefined,
        status: 'pending',
      },
      depth: 1,
    })

    const leave = toLeaveResponse(created as never)
    const emp = employee as {
      fullName: string
      email: string
    }

    void Promise.allSettled([
      notifyLeaveSubmitted({
        to: emp.email,
        fullName: emp.fullName,
        leaveType: leave.leaveType,
        startDate: leave.startDate,
        endDate: leave.endDate,
        reason: leave.reason,
      }),
      notifyHrOfLeaveRequest({
        fullName: emp.fullName,
        email: emp.email,
        leaveType: leave.leaveType,
        startDate: leave.startDate,
        endDate: leave.endDate,
        reason: leave.reason,
      }),
    ])

    return NextResponse.json(leave, { status: 201 })
  } catch (e) {
    console.error('[admin/hr/leave POST]', e)
    return NextResponse.json({ error: 'Failed to create leave request' }, { status: 500 })
  }
}
