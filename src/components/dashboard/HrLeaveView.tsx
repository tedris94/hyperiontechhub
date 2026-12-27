'use client'

import { useEffect, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import { Calendar, CheckCircle, Plus, X, XCircle } from 'lucide-react'
import {
  LEAVE_STATUS_LABELS,
  LEAVE_TYPE_LABELS,
  type LeaveStatus,
  type LeaveType,
} from '@/lib/hr'

type EmployeeOption = {
  id: number | string
  fullName: string
  email: string
  department: string
}

type LeaveRequest = {
  id: number | string
  employee: EmployeeOption | null
  leaveType: LeaveType
  startDate: string
  endDate: string
  reason: string
  status: LeaveStatus
  decisionNote: string
  decidedBy: string
  decidedAt: string | null
  createdAt: string
}

export function HrLeaveView({ role }: { role: string }) {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([])
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [form, setForm] = useState({
    employeeId: '',
    leaveType: 'annual' as LeaveType,
    startDate: '',
    endDate: '',
    reason: '',
  })

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [leaveRes, empRes] = await Promise.all([
        fetch('/api/admin/hr/leave', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/admin/hr/employees', { credentials: 'include', cache: 'no-store' }),
      ])
      if (!leaveRes.ok) throw new Error('Could not load leave requests.')
      if (!empRes.ok) throw new Error('Could not load employees.')
      setLeaves((await leaveRes.json()) as LeaveRequest[])
      const emps = (await empRes.json()) as Array<{
        id: number | string
        fullName: string
        email: string
        department: string
      }>
      setEmployees(
        emps.map((e) => ({
          id: e.id,
          fullName: e.fullName,
          email: e.email,
          department: e.department,
        })),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load leave data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function createLeave() {
    if (!form.employeeId || !form.startDate || !form.endDate) {
      setModalError('Employee and dates are required.')
      return
    }
    setSaving(true)
    setModalError(null)
    try {
      const res = await fetch('/api/admin/hr/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          employeeId: form.employeeId,
          leaveType: form.leaveType,
          startDate: new Date(form.startDate).toISOString(),
          endDate: new Date(form.endDate).toISOString(),
          reason: form.reason,
        }),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(data?.error || 'Could not create leave request.')
      }
      setShowModal(false)
      setForm({
        employeeId: '',
        leaveType: 'annual',
        startDate: '',
        endDate: '',
        reason: '',
      })
      await load()
    } catch (e) {
      setModalError(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setSaving(false)
    }
  }

  async function decide(id: number | string, status: 'approved' | 'rejected') {
    const note =
      status === 'rejected'
        ? window.prompt('Optional rejection note for the employee:') || ''
        : window.prompt('Optional approval note:') || ''
    const res = await fetch(`/api/admin/hr/leave/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status, decisionNote: note }),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || 'Update failed')
      return
    }
    await load()
  }

  return (
    <DashboardLayout title="HR · Leave" role={role}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl text-[#1a1f71] mb-1">Leave requests</h2>
            <p className="text-gray-600">Submit and approve staff leave</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setModalError(null)
              setShowModal(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] px-5 py-3 text-white"
          >
            <Plus className="h-4 w-4" />
            New leave request
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">Pending</div>
            <div className="text-3xl text-amber-600">
              {leaves.filter((l) => l.status === 'pending').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">Approved</div>
            <div className="text-3xl text-green-600">
              {leaves.filter((l) => l.status === 'approved').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">Rejected</div>
            <div className="text-3xl text-red-600">
              {leaves.filter((l) => l.status === 'rejected').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">Total</div>
            <div className="text-3xl text-[#1a1f71]">{leaves.length}</div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading leave requests…</div>
        ) : leaves.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-12 text-center text-gray-500">
            <Calendar className="mx-auto mb-3 h-12 w-12 text-gray-300" />
            No leave requests yet.
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Employee</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Type</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Dates</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Status</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave) => (
                  <tr key={leave.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#1a1f71]">
                        {leave.employee?.fullName || '—'}
                      </div>
                      <div className="text-xs text-gray-400">{leave.employee?.department}</div>
                    </td>
                    <td className="py-3 px-4 text-sm">{LEAVE_TYPE_LABELS[leave.leaveType]}</td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {new Date(leave.startDate).toLocaleDateString()} –{' '}
                      {new Date(leave.endDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">
                        {LEAVE_STATUS_LABELS[leave.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {leave.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void decide(leave.id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-3 py-1.5 text-sm text-green-700"
                          >
                            <CheckCircle className="h-4 w-4" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void decide(leave.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-sm text-red-700"
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">
                          {leave.decidedBy ? `By ${leave.decidedBy}` : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-xl text-[#1a1f71]">New leave request</h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              {modalError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {modalError}
                </div>
              )}
              <div>
                <label className="mb-1 block text-sm text-gray-700">Employee</label>
                <select
                  className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                >
                  <option value="">Select employee</option>
                  {employees.map((e) => (
                    <option key={e.id} value={String(e.id)}>
                      {e.fullName} — {e.department}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-700">Leave type</label>
                <select
                  className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                  value={form.leaveType}
                  onChange={(e) =>
                    setForm({ ...form, leaveType: e.target.value as LeaveType })
                  }
                >
                  {Object.entries(LEAVE_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm text-gray-700">Start</label>
                  <input
                    type="date"
                    className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-700">End</label>
                  <input
                    type="date"
                    className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-700">Reason</label>
                <textarea
                  rows={3}
                  className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 rounded-xl border-2 border-gray-200 py-3"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void createLeave()}
                  className="flex-1 rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] py-3 text-white disabled:opacity-60"
                >
                  {saving ? 'Submitting…' : 'Submit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
