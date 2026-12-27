import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import {
  computePayslipAmounts,
  minutesBetween,
  toPayrollRunResponse,
  toPayslipResponse,
} from '@/lib/hrExtended'
import { notifyPayslipReady } from '@/lib/hrOpsEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrCreate, hrFind, hrUpdate } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const payload = await getPayloadSingleton()
    const [runs, slips] = await Promise.all([
      hrFind(payload, { collection: 'payroll-runs', limit: 200, sort: '-createdAt', depth: 0 }),
      hrFind(payload, { collection: 'payslips', limit: 500, sort: '-createdAt', depth: 1 }),
    ])
    return NextResponse.json({
      runs: runs.docs.map((d) => toPayrollRunResponse(d as never)),
      payslips: slips.docs.map((d) => toPayslipResponse(d as never)),
    })
  } catch (e) {
    console.error('[admin/hr/payroll GET]', e)
    return NextResponse.json({ error: 'Failed to load payroll' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response

  try {
    const body = (await request.json()) as {
      action?: 'create_run' | 'generate' | 'finalize' | 'mark_paid'
      label?: string
      periodStart?: string
      periodEnd?: string
      notes?: string
      payrollRunId?: number | string
      allowancesByEmployee?: Record<string, number>
      deductionsByEmployee?: Record<string, number>
    }

    const payload = await getPayloadSingleton()
    const action = body.action || 'create_run'

    if (action === 'create_run') {
      if (!body.label?.trim() || !body.periodStart || !body.periodEnd) {
        return NextResponse.json(
          { error: 'Label, period start, and period end are required.' },
          { status: 400 },
        )
      }
      const created = await hrCreate(payload, {
        collection: 'payroll-runs',
        data: {
          label: body.label.trim(),
          periodStart: body.periodStart,
          periodEnd: body.periodEnd,
          status: 'draft',
          currency: 'NGN',
          notes: body.notes?.trim() || undefined,
        },
      })
      return NextResponse.json(toPayrollRunResponse(created as never), { status: 201 })
    }

    if (!body.payrollRunId) {
      return NextResponse.json({ error: 'payrollRunId is required.' }, { status: 400 })
    }

    if (action === 'generate') {
      const run = await hrFind(payload, {
        collection: 'payroll-runs',
        where: { id: { equals: body.payrollRunId } },
        limit: 1,
      })
      const runDoc = run.docs[0] as
        | { id: number | string; label: string; periodStart: string; periodEnd: string; status?: string }
        | undefined
      if (!runDoc) {
        return NextResponse.json({ error: 'Payroll run not found.' }, { status: 404 })
      }
      if (runDoc.status !== 'draft') {
        return NextResponse.json({ error: 'Only draft runs can be regenerated.' }, { status: 400 })
      }

      // Clear existing draft payslips for this run
      const existingSlips = await hrFind(payload, {
        collection: 'payslips',
        where: { payrollRun: { equals: body.payrollRunId } },
        limit: 500,
      })
      for (const slip of existingSlips.docs as Array<{ id: number | string }>) {
        await payload.delete({
          collection: 'payslips' as 'applications',
          id: slip.id,
          overrideAccess: true,
        })
      }

      const employees = await hrFind(payload, {
        collection: 'employees',
        where: {
          or: [{ status: { equals: 'active' } }, { status: { equals: 'on_leave' } }],
        },
        limit: 500,
      })

      const attendance = await hrFind(payload, {
        collection: 'attendance-records',
        where: {
          and: [
            { workDate: { greater_than_equal: runDoc.periodStart } },
            { workDate: { less_than_equal: runDoc.periodEnd } },
            { status: { in: ['closed', 'manual'] } },
          ],
        },
        limit: 2000,
      })

      const createdSlips = []
      for (const emp of employees.docs as Array<{
        id: number | string
        fullName: string
        email: string
        baseSalary?: number | null
        hourlyRate?: number | null
        currency?: string | null
      }>) {
        const empAttendance = (attendance.docs as Array<{
          employee?: number | { id?: number | string } | null
          clockIn: string
          clockOut?: string | null
          totalMinutes?: number | null
        }>).filter((a) => {
          const eid =
            a.employee && typeof a.employee === 'object' ? a.employee.id : a.employee
          return String(eid) === String(emp.id)
        })

        let overtimeMinutes = 0
        for (const day of empAttendance) {
          const mins =
            day.totalMinutes ??
            (day.clockOut ? minutesBetween(day.clockIn, day.clockOut) : 0)
          overtimeMinutes += Math.max(0, mins - 8 * 60)
        }

        const baseSalary = Number(emp.baseSalary) || 0
        const allowances = Number(body.allowancesByEmployee?.[String(emp.id)] || 0)
        const deductions = Number(body.deductionsByEmployee?.[String(emp.id)] || 0)
        const overtimeHours = Math.round((overtimeMinutes / 60) * 100) / 100
        const amounts = computePayslipAmounts({
          baseSalary,
          allowances,
          deductions,
          overtimeHours,
          hourlyRate: emp.hourlyRate,
        })

        const slip = await hrCreate(payload, {
          collection: 'payslips',
          data: {
            payrollRun: body.payrollRunId,
            employee: emp.id,
            baseSalary,
            allowances,
            deductions,
            overtimeHours,
            overtimePay: amounts.overtimePay,
            attendanceDays: empAttendance.length,
            grossPay: amounts.grossPay,
            netPay: amounts.netPay,
            currency: emp.currency || 'NGN',
            status: 'draft',
          },
          depth: 1,
        })
        createdSlips.push(toPayslipResponse(slip as never))
      }

      return NextResponse.json({
        run: toPayrollRunResponse(runDoc as never),
        payslips: createdSlips,
      })
    }

    if (action === 'finalize' || action === 'mark_paid') {
      const nextStatus = action === 'finalize' ? 'finalized' : 'paid'
      const stamp =
        action === 'finalize'
          ? { finalizedAt: new Date().toISOString() }
          : { paidAt: new Date().toISOString(), finalizedAt: new Date().toISOString() }

      const updatedRun = await hrUpdate(payload, {
        collection: 'payroll-runs',
        id: body.payrollRunId,
        data: { status: nextStatus, ...stamp },
      })

      const slips = await hrFind(payload, {
        collection: 'payslips',
        where: { payrollRun: { equals: body.payrollRunId } },
        limit: 500,
        depth: 1,
      })

      for (const slip of slips.docs as Array<{ id: number | string }>) {
        await hrUpdate(payload, {
          collection: 'payslips',
          id: slip.id,
          data: { status: nextStatus },
        })
      }

      if (action === 'finalize') {
        const runLabel = (updatedRun as { label?: string }).label || 'Payroll'
        for (const slip of slips.docs as Array<{
          netPay: number
          currency?: string | null
          employee?: { email?: string; fullName?: string } | number | null
        }>) {
          const emp =
            slip.employee && typeof slip.employee === 'object' ? slip.employee : null
          if (emp?.email) {
            void notifyPayslipReady({
              to: emp.email,
              fullName: emp.fullName || 'Team member',
              periodLabel: runLabel,
              netPay: Number(slip.netPay) || 0,
              currency: slip.currency || 'NGN',
            }).catch((err) => console.error('[payroll] payslip mail', err))
          }
        }
      }

      return NextResponse.json({
        run: toPayrollRunResponse(updatedRun as never),
        payslips: slips.docs.map((d) => toPayslipResponse(d as never)),
      })
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
  } catch (e) {
    console.error('[admin/hr/payroll POST]', e)
    return NextResponse.json({ error: 'Failed to process payroll' }, { status: 500 })
  }
}
