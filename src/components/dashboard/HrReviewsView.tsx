'use client'

import { useEffect, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import { Plus, Star, X } from 'lucide-react'
import { REVIEW_STATUS_LABELS, type ReviewStatus } from '@/lib/hrExtended'

type EmployeeOption = { id: number | string; fullName: string; department: string }
type Review = {
  id: number | string
  employee: { fullName: string; department: string } | null
  reviewerName: string
  periodLabel: string
  periodStart: string
  periodEnd: string
  overallRating: number
  strengths: string
  improvements: string
  goals: string
  status: ReviewStatus
}

export function HrReviewsView({ role }: { role: string }) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)
  const [form, setForm] = useState({
    employeeId: '',
    reviewerName: '',
    periodLabel: '',
    periodStart: '',
    periodEnd: '',
    overallRating: 3,
    strengths: '',
    improvements: '',
    goals: '',
    submitNow: true,
  })

  async function load() {
    setLoading(true)
    try {
      const [rRes, eRes] = await Promise.all([
        fetch('/api/admin/hr/reviews', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/admin/hr/employees', { credentials: 'include', cache: 'no-store' }),
      ])
      if (!rRes.ok || !eRes.ok) throw new Error('Could not load reviews.')
      setReviews((await rRes.json()) as Review[])
      const emps = (await eRes.json()) as Array<{
        id: number | string
        fullName: string
        department: string
      }>
      setEmployees(emps.map((e) => ({ id: e.id, fullName: e.fullName, department: e.department })))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function save() {
    setSaving(true)
    setModalError(null)
    try {
      const res = await fetch('/api/admin/hr/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          employeeId: form.employeeId,
          reviewerName: form.reviewerName,
          periodLabel: form.periodLabel,
          periodStart: new Date(form.periodStart).toISOString(),
          periodEnd: new Date(form.periodEnd).toISOString(),
          overallRating: form.overallRating,
          strengths: form.strengths,
          improvements: form.improvements,
          goals: form.goals,
          status: form.submitNow ? 'submitted' : 'draft',
        }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || 'Save failed')
      setShowModal(false)
      await load()
    } catch (e) {
      setModalError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function acknowledge(id: number | string) {
    const res = await fetch(`/api/admin/hr/reviews/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status: 'acknowledged' }),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || 'Update failed')
      return
    }
    await load()
  }

  return (
    <DashboardLayout title="HR · Reviews" role={role}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl text-[#1a1f71] mb-1">Performance reviews</h2>
            <p className="text-gray-600">Create and track staff performance reviews</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setModalError(null)
              setShowModal(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] px-5 py-3 text-white"
          >
            <Plus className="h-4 w-4" /> New review
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center text-gray-500 py-10">Loading…</div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-gray-500 shadow">
            <Star className="mx-auto mb-3 h-12 w-12 text-gray-300" />
            No performance reviews yet.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow">
            <table className="w-full">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Employee</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Period</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Rating</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Reviewer</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Status</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100">
                    <td className="px-4 py-3 text-sm font-medium text-[#1a1f71]">
                      {r.employee?.fullName || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm">{r.periodLabel}</td>
                    <td className="px-4 py-3 text-sm">{r.overallRating}/5</td>
                    <td className="px-4 py-3 text-sm">{r.reviewerName}</td>
                    <td className="px-4 py-3 text-sm">{REVIEW_STATUS_LABELS[r.status]}</td>
                    <td className="px-4 py-3">
                      {r.status === 'submitted' && (
                        <button
                          type="button"
                          onClick={() => void acknowledge(r.id)}
                          className="rounded-lg bg-green-50 px-3 py-1.5 text-xs text-green-700"
                        >
                          Mark acknowledged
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-xl text-[#1a1f71]">New performance review</h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <div className="space-y-3 p-6">
              {modalError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {modalError}
                </div>
              )}
              <select
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              >
                <option value="">Select employee</option>
                {employees.map((e) => (
                  <option key={e.id} value={String(e.id)}>
                    {e.fullName}
                  </option>
                ))}
              </select>
              <input
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                placeholder="Reviewer name"
                value={form.reviewerName}
                onChange={(e) => setForm({ ...form, reviewerName: e.target.value })}
              />
              <input
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                placeholder="Period label (e.g. Q1 2026)"
                value={form.periodLabel}
                onChange={(e) => setForm({ ...form, periodLabel: e.target.value })}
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
              <label className="block text-sm text-gray-700">
                Overall rating: {form.overallRating}/5
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={form.overallRating}
                  onChange={(e) => setForm({ ...form, overallRating: Number(e.target.value) })}
                  className="mt-2 w-full"
                />
              </label>
              <textarea
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                rows={2}
                placeholder="Strengths"
                value={form.strengths}
                onChange={(e) => setForm({ ...form, strengths: e.target.value })}
              />
              <textarea
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                rows={2}
                placeholder="Improvements"
                value={form.improvements}
                onChange={(e) => setForm({ ...form, improvements: e.target.value })}
              />
              <textarea
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                rows={2}
                placeholder="Goals"
                value={form.goals}
                onChange={(e) => setForm({ ...form, goals: e.target.value })}
              />
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.submitNow}
                  onChange={(e) => setForm({ ...form, submitNow: e.target.checked })}
                />
                Submit and email employee
              </label>
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                className="w-full rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] py-3 text-white disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
