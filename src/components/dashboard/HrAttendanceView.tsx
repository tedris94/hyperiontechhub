'use client'

import { useEffect, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import { Clock, LogIn, LogOut, AlertTriangle } from 'lucide-react'
import { ATTENDANCE_STATUS_LABELS, type AttendanceStatus } from '@/lib/hrExtended'

type EmployeeOption = { id: number | string; fullName: string; department: string }
type AttendanceRow = {
  id: number | string
  employee: { id?: number | string; fullName: string; department: string } | null
  workDate: string
  clockIn: string
  clockOut: string | null
  status: AttendanceStatus
  totalMinutes: number | null
}

export function HrAttendanceView({ role }: { role: string }) {
  const [rows, setRows] = useState<AttendanceRow[]>([])
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [employeeId, setEmployeeId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [aRes, eRes] = await Promise.all([
        fetch('/api/admin/hr/attendance', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/admin/hr/employees', { credentials: 'include', cache: 'no-store' }),
      ])
      if (!aRes.ok || !eRes.ok) throw new Error('Could not load attendance data.')
      setRows((await aRes.json()) as AttendanceRow[])
      const emps = (await eRes.json()) as Array<{
        id: number | string
        fullName: string
        department: string
        status: string
      }>
      setEmployees(
        emps
          .filter((e) => e.status === 'active' || e.status === 'onboarding')
          .map((e) => ({ id: e.id, fullName: e.fullName, department: e.department })),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function postAction(action: 'clock_in' | 'clock_out' | 'flag_missing', recordId?: number | string) {
    if (action !== 'flag_missing' && !employeeId) {
      setError('Select an employee first.')
      return
    }
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/admin/hr/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action,
          employeeId: employeeId || undefined,
          recordId,
        }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || 'Action failed')
      setNotice(
        action === 'clock_in'
          ? 'Clocked in.'
          : action === 'clock_out'
            ? 'Clocked out.'
            : 'Missing clock-out flagged and employee notified.',
      )
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardLayout title="HR · Attendance" role={role}>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl text-[#1a1f71] mb-1">Attendance clocks</h2>
          <p className="text-gray-600">Clock staff in/out and flag missing clock-outs</p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {notice}
          </div>
        )}

        <div className="rounded-2xl bg-white p-5 shadow flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-sm text-gray-700">Employee</label>
            <select
              className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e.id} value={String(e.id)}>
                  {e.fullName} — {e.department}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void postAction('clock_in')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1A2BC2] px-4 py-2.5 text-white disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" /> Clock in
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void postAction('clock_out')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0D0D52] px-4 py-2.5 text-white disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" /> Clock out
          </button>
        </div>

        {loading ? (
          <div className="text-gray-500 py-8 text-center">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-gray-500 shadow">
            <Clock className="mx-auto mb-3 h-12 w-12 text-gray-300" />
            No attendance records yet.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow">
            <table className="w-full">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Employee</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">In</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Out</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Hours</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Status</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-gray-100">
                    <td className="px-4 py-3 text-sm font-medium text-[#1a1f71]">
                      {row.employee?.fullName || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {new Date(row.workDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {new Date(row.clockIn).toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {row.clockOut ? new Date(row.clockOut).toLocaleTimeString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {row.totalMinutes != null
                        ? `${Math.floor(row.totalMinutes / 60)}h ${row.totalMinutes % 60}m`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {ATTENDANCE_STATUS_LABELS[row.status]}
                    </td>
                    <td className="px-4 py-3">
                      {row.status === 'open' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void postAction('flag_missing', row.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" /> Flag missing out
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
