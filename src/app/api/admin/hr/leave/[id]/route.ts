import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import { toLeaveResponse, type LeaveStatus } from '@/lib/hr'
import { notifyLeaveDecision } from '@/lib/hrEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrDelete, hrFindByID, hrUpdate } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function parseId(raw: string): number | string {
  const n = Number(raw)
  return Number.isFinite(n) ? n : raw
}

type RouteContext = { params: Promise<{ id: string }> }

export async function PUT(request: Request, { params }: RouteContext) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const body = (await request.json()) as {
      status?: LeaveStatus
      decisionNote?: string
    }

    if (!body.status || !['approved', 'rejected', 'cancelled', 'pending'].includes(body.status)) {
      return NextResponse.json({ error: 'Valid status is required.' }, { status: 400 })
    }

    const payload = await getPayloadSingleton()
    const existing = await hrFindByID(payload, {
      collection: 'leave-requests',
      id: parseId(id),
      depth: 1,
    })

    const deciding = body.status === 'approved' || body.status === 'rejected'
    const updated = await hrUpdate(payload, {
      collection: 'leave-requests',
      id: parseId(id),
      data: {
        status: body.status,
        decisionNote: body.decisionNote?.trim() || undefined,
        ...(deciding
          ? {
              decidedBy: auth.user?.fullName || auth.user?.email || 'HR',
              decidedAt: new Date().toISOString(),
            }
          : {}),
      },
      depth: 1,
    })

    const leave = toLeaveResponse(updated as never)
    const previous = toLeaveResponse(existing as never)

    if (
      deciding &&
      leave.employee?.email &&
      previous.status !== body.status
    ) {
      void notifyLeaveDecision({
        to: leave.employee.email,
        fullName: leave.employee.fullName,
        leaveType: leave.leaveType,
        startDate: leave.startDate,
        endDate: leave.endDate,
        status: body.status as 'approved' | 'rejected',
        decisionNote: leave.decisionNote,
      }).catch((err) => console.error('[admin/hr/leave] decision email', err))
    }

    // Keep employee status in sync for approved leave windows (lightweight).
    if (body.status === 'approved' && leave.employee?.id) {
      try {
        await hrUpdate(payload, {
          collection: 'employees',
          id: leave.employee.id,
          data: { status: 'on_leave' },
        })
      } catch (err) {
        console.warn('[admin/hr/leave] employee status sync', err)
      }
    }

    return NextResponse.json(leave)
  } catch (e) {
    console.error('[admin/hr/leave PUT]', e)
    return NextResponse.json({ error: 'Failed to update leave request' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  if (auth.user?.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only super admin can delete leave requests.' }, { status: 403 })
  }
  try {
    const { id } = await params
    const payload = await getPayloadSingleton()
    await hrDelete(payload, { collection: 'leave-requests', id: parseId(id) })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[admin/hr/leave DELETE]', e)
    return NextResponse.json({ error: 'Failed to delete leave request' }, { status: 500 })
  }
}
