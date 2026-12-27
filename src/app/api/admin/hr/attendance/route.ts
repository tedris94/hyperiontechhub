import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import {
  minutesBetween,
  toAttendanceResponse,
  workDateKey,
} from '@/lib/hrExtended'
import { notifyMissingClockOut } from '@/lib/hrOpsEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrCreate, hrFind, hrFindByID, hrUpdate } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const payload = await getPayloadSingleton()
    const result = await hrFind(payload, {
      collection: 'attendance-records',
      limit: 500,
      sort: '-clockIn',
      depth: 1,
    })
    return NextResponse.json(result.docs.map((d) => toAttendanceResponse(d as never)), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (e) {
    console.error('[admin/hr/attendance GET]', e)
    return NextResponse.json({ error: 'Failed to load attendance' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response

  try {
    const body = (await request.json()) as {
      action?: 'clock_in' | 'clock_out' | 'manual' | 'flag_missing'
      employeeId?: number | string
      clockIn?: string
      clockOut?: string
      workDate?: string
      notes?: string
      recordId?: number | string
    }

    const payload = await getPayloadSingleton()
    const action = body.action || 'clock_in'

    if (action === 'flag_missing' && body.recordId) {
      const existing = await hrFindByID(payload, {
        collection: 'attendance-records',
        id: body.recordId,
        depth: 1,
      })
      const updated = await hrUpdate(payload, {
        collection: 'attendance-records',
        id: body.recordId,
        data: { status: 'missing_clock_out' },
        depth: 1,
      })
      const row = toAttendanceResponse(updated as never)
      if (row.employee?.email) {
        void notifyMissingClockOut({
          to: row.employee.email,
          fullName: row.employee.fullName,
          workDate: row.workDate,
        }).catch((err) => console.error('[attendance] missing clock-out mail', err))
      }
      void existing
      return NextResponse.json(row)
    }

    if (!body.employeeId) {
      return NextResponse.json({ error: 'employeeId is required.' }, { status: 400 })
    }

    if (action === 'clock_in') {
      const open = await hrFind(payload, {
        collection: 'attendance-records',
        where: {
          and: [
            { employee: { equals: body.employeeId } },
            { status: { equals: 'open' } },
          ],
        },
        limit: 1,
      })
      if (open.docs.length > 0) {
        return NextResponse.json(
          { error: 'Employee already has an open clock-in.', record: toAttendanceResponse(open.docs[0] as never) },
          { status: 409 },
        )
      }
      const now = new Date()
      const created = await hrCreate(payload, {
        collection: 'attendance-records',
        data: {
          employee: body.employeeId,
          workDate: body.workDate || workDateKey(now),
          clockIn: body.clockIn || now.toISOString(),
          status: 'open',
          source: 'clock',
          notes: body.notes?.trim() || undefined,
        },
        depth: 1,
      })
      return NextResponse.json(toAttendanceResponse(created as never), { status: 201 })
    }

    if (action === 'clock_out') {
      const open = await hrFind(payload, {
        collection: 'attendance-records',
        where: {
          and: [
            { employee: { equals: body.employeeId } },
            { status: { equals: 'open' } },
          ],
        },
        limit: 1,
        sort: '-clockIn',
        depth: 1,
      })
      if (!open.docs[0]) {
        return NextResponse.json({ error: 'No open clock-in found for this employee.' }, { status: 404 })
      }
      const current = open.docs[0] as { id: number | string; clockIn: string }
      const clockOut = body.clockOut || new Date().toISOString()
      const updated = await hrUpdate(payload, {
        collection: 'attendance-records',
        id: current.id,
        data: {
          clockOut,
          status: 'closed',
          totalMinutes: minutesBetween(current.clockIn, clockOut),
        },
        depth: 1,
      })
      return NextResponse.json(toAttendanceResponse(updated as never))
    }

    // manual
    if (!body.clockIn) {
      return NextResponse.json({ error: 'clockIn is required for manual entries.' }, { status: 400 })
    }
    const clockOut = body.clockOut || undefined
    const created = await hrCreate(payload, {
      collection: 'attendance-records',
      data: {
        employee: body.employeeId,
        workDate: body.workDate || workDateKey(new Date(body.clockIn)),
        clockIn: body.clockIn,
        clockOut,
        status: clockOut ? 'manual' : 'open',
        source: 'manual',
        totalMinutes: clockOut ? minutesBetween(body.clockIn, clockOut) : undefined,
        notes: body.notes?.trim() || undefined,
      },
      depth: 1,
    })
    return NextResponse.json(toAttendanceResponse(created as never), { status: 201 })
  } catch (e) {
    console.error('[admin/hr/attendance POST]', e)
    return NextResponse.json({ error: 'Failed to update attendance' }, { status: 500 })
  }
}
