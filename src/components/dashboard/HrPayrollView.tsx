'use client'

import { useEffect, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import { Banknote, Plus, X } from 'lucide-react'
import { PAYROLL_STATUS_LABELS, type PayrollStatus } from '@/lib/hrExtended'

type PayrollRun = {
  id: number | string
  label: string
  periodStart: string
  periodEnd: string
  status: PayrollStatus
  currency: string
}

type Payslip = {
  id: number | string
  payrollRun: { id?: number | string; label: string } | null
  employee: { fullName: string; email: string } | null
  baseSalary: number
  allowances: number
  deductions: number
  overtimeHours: number
  overtimePay: number
  attendanceDays: number
  grossPay: number
  netPay: number
  currency: string
  status: PayrollStatus
}

export function HrPayrollView({ role }: { role: string }) {
  const [runs, setRuns] = useState<PayrollRun[]>([])
  const [payslips, setPayslips] = useState<Payslip[]>([])
  const [selectedRunId, setSelectedRunId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({
    label: '',
    periodStart: '',
    periodEnd: '',
    notes: '',
  })

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/hr/payroll', {
        credentials: 'include',
        cache: 'no-store',
      })
      if (!res.ok) throw new Error('Could not load payroll.')
      const data = (await res.json()) as { runs: PayrollRun[]; payslips: Payslip[] }
      setRuns(data.runs)
      setPayslips(data.payslips)
      if (!selectedRunId && data.runs[0]) setSelectedRunId(String(data.runs[0].id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function createRun() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/hr/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'create_run',
          label: form.label,
          periodStart: new Date(form.periodStart).toISOString(),
          periodEnd: new Date(form.periodEnd).toISOString(),
          notes: form.notes,
        }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string; id?: number | string } | null
      if (!res.ok) throw new Error(data?.error || 'Create failed')
      setShowModal(false)
      setNotice('Payroll run created.')
      await load()
      if (data?.id) setSelectedRunId(String(data.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  async function runAction(action: 'generate' | 'finalize' | 'mark_paid') {
    if (!selectedRunId) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/admin/hr/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action, payrollRunId: selectedRunId }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || 'Action failed')
      setNotice(
        action === 'generate'
          ? 'Payslips generated from salary + attendance.'
          : action === 'finalize'
            ? 'Payroll finalized; payslip emails sent.'
            : 'Payroll marked as paid.',
      )
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  const selectedRun = runs.find((r) => String(r.id) === selectedRunId)
  const slipsForRun = payslips.filter(
    (p) => String(p.payrollRun?.id) === selectedRunId,
  )

  return (
    <DashboardLayout title="HR · Payroll" role={role}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl text-[#1a1f71] mb-1">Payroll</h2>
            <p className="text-gray-600">
              Generate payslips from base salary, overtime (attendance over 8h/day), and finalize
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] px-5 py-3 text-white"
          >
            <Plus className="h-4 w-4" /> New payroll run
          </button>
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

        {loading ? (
          <div className="text-center text-gray-500 py-10">Loading…</div>
        ) : runs.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-gray-500 shadow">
            <Banknote className="mx-auto mb-3 h-12 w-12 text-gray-300" />
            No payroll runs yet. Set employee base salaries first, then create a run.
          </div>
        ) : (
          <>
            <div className="rounded-2xl bg-white p-5 shadow flex flex-wrap items-end gap-3">
              <div className="min-w-[240px] flex-1">
                <label className="mb-1 block text-sm text-gray-700">Payroll run</label>
                <select
                  className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                  value={selectedRunId}
                  onChange={(e) => setSelectedRunId(e.target.value)}
                >
                  {runs.map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.label} ({PAYROLL_STATUS_LABELS[r.status]})
                    </option>
                  ))}
                </select>
              </div>
              {selectedRun?.status === 'draft' && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction('generate')}
                    className="rounded-xl bg-[#1A2BC2] px-4 py-2.5 text-white disabled:opacity-60"
                  >
                    Generate payslips
                  </button>
                  <button
                    type="button"
                    disabled={busy || slipsForRun.length === 0}
                    onClick={() => void runAction('finalize')}
                    className="rounded-xl bg-green-600 px-4 py-2.5 text-white disabled:opacity-60"
                  >
                    Finalize & email
                  </button>
                </>
              )}
              {selectedRun?.status === 'finalized' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runAction('mark_paid')}
                  className="rounded-xl bg-[#0D0D52] px-4 py-2.5 text-white disabled:opacity-60"
                >
                  Mark paid
                </button>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl bg-white shadow">
              <table className="w-full">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm text-gray-600">Employee</th>
                    <th className="px-4 py-3 text-left text-sm text-gray-600">Days</th>
                    <th className="px-4 py-3 text-left text-sm text-gray-600">OT hrs</th>
                    <th className="px-4 py-3 text-left text-sm text-gray-600">Gross</th>
                    <th className="px-4 py-3 text-left text-sm text-gray-600">Net</th>
                    <th className="px-4 py-3 text-left text-sm text-gray-600">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {slipsForRun.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        No payslips for this run yet. Click Generate payslips.
                      </td>
                    </tr>
                  ) : (
                    slipsForRun.map((s) => (
                      <tr key={s.id} className="border-b border-gray-100">
                        <td className="px-4 py-3 text-sm font-medium text-[#1a1f71]">
                          {s.employee?.fullName || '—'}
                        </td>
                        <td className="px-4 py-3 text-sm">{s.attendanceDays}</td>
                        <td className="px-4 py-3 text-sm">{s.overtimeHours}</td>
                        <td className="px-4 py-3 text-sm">
                          {s.currency} {s.grossPay.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium">
                          {s.currency} {s.netPay.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {PAYROLL_STATUS_LABELS[s.status]}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-xl text-[#1a1f71]">New payroll run</h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <div className="space-y-3 p-6">
              <input
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                placeholder="Label (e.g. March 2026 payroll)"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  className="rounded-xl border-2 border-gray-200 px-4 py-2.5"
                  value={form.periodStart}
                  onChange={(e) => setForm({ ...form, periodStart: e.target.value })}
                />
                <input
                  type="date"
                  className="rounded-xl border-2 border-gray-200 px-4 py-2.5"
                  value={form.periodEnd}
                  onChange={(e) => setForm({ ...form, periodEnd: e.target.value })}
                />
              </div>
              <textarea
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                rows={2}
                placeholder="Notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void createRun()}
                className="w-full rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] py-3 text-white disabled:opacity-60"
              >
                {busy ? 'Creating…' : 'Create run'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
