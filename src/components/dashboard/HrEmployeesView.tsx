'use client'

import { useEffect, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import {
  Briefcase,
  CheckCircle,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import {
  EMPLOYEE_STATUS_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  type EmployeeStatus,
  type EmploymentType,
  type OnboardingTask,
} from '@/lib/hr'
import { useAuth } from '@/contexts/AuthContext'

type Employee = {
  id: number | string
  fullName: string
  email: string
  phone: string
  employeeCode: string
  jobTitle: string
  department: string
  employmentType: EmploymentType
  status: EmployeeStatus
  startDate: string
  endDate: string | null
  workLocation: string
  baseSalary: number
  currency: string
  bankName: string
  bankAccount: string
  hourlyRate: number | null
  notes: string
  onboardingTasks: OnboardingTask[]
  onboardingProgress: { completed: number; total: number }
}

type FormState = {
  fullName: string
  email: string
  phone: string
  jobTitle: string
  department: string
  employmentType: EmploymentType
  status: EmployeeStatus
  startDate: string
  workLocation: string
  baseSalary: string
  currency: string
  bankName: string
  bankAccount: string
  hourlyRate: string
  notes: string
}

const EMPTY: FormState = {
  fullName: '',
  email: '',
  phone: '',
  jobTitle: '',
  department: '',
  employmentType: 'full_time',
  status: 'onboarding',
  startDate: new Date().toISOString().slice(0, 10),
  workLocation: '',
  baseSalary: '',
  currency: 'NGN',
  bankName: '',
  bankAccount: '',
  hourlyRate: '',
  notes: '',
}

export function HrEmployeesView({ role }: { role: string }) {
  const { user } = useAuth()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [tasks, setTasks] = useState<OnboardingTask[]>([])
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/hr/employees', {
        credentials: 'include',
        cache: 'no-store',
      })
      if (!res.ok) throw new Error('Could not load employees.')
      setEmployees((await res.json()) as Employee[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load employees.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY)
    setTasks([])
    setModalError(null)
    setShowModal(true)
  }

  function openEdit(emp: Employee) {
    setEditing(emp)
    setForm({
      fullName: emp.fullName,
      email: emp.email,
      phone: emp.phone,
      jobTitle: emp.jobTitle,
      department: emp.department,
      employmentType: emp.employmentType,
      status: emp.status,
      startDate: emp.startDate.slice(0, 10),
      workLocation: emp.workLocation,
      baseSalary: emp.baseSalary ? String(emp.baseSalary) : '',
      currency: emp.currency || 'NGN',
      bankName: emp.bankName || '',
      bankAccount: emp.bankAccount || '',
      hourlyRate: emp.hourlyRate != null ? String(emp.hourlyRate) : '',
      notes: emp.notes,
    })
    setTasks(emp.onboardingTasks || [])
    setModalError(null)
    setShowModal(true)
  }

  async function save() {
    if (!form.fullName.trim() || !form.email.trim() || !form.jobTitle.trim() || !form.department.trim()) {
      setModalError('Name, email, job title, and department are required.')
      return
    }
    setSaving(true)
    setModalError(null)
    try {
      const payload = {
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        baseSalary: form.baseSalary ? Number(form.baseSalary) : 0,
        hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : null,
        ...(editing ? { onboardingTasks: tasks } : { seedOnboarding: true }),
      }
      const res = await fetch(
        editing ? `/api/admin/hr/employees/${editing.id}` : '/api/admin/hr/employees',
        {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        },
      )
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(data?.error || 'Save failed')
      }
      setShowModal(false)
      await load()
    } catch (e) {
      setModalError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function remove(emp: Employee) {
    if (!confirm(`Delete employee ${emp.fullName}?`)) return
    const res = await fetch(`/api/admin/hr/employees/${emp.id}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || 'Delete failed')
      return
    }
    await load()
  }

  function toggleTask(index: number) {
    setTasks((prev) =>
      prev.map((t, i) =>
        i === index
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : null,
            }
          : t,
      ),
    )
  }

  return (
    <DashboardLayout title="HR · Employees" role={role}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl text-[#1a1f71] mb-1">Employees</h2>
            <p className="text-gray-600">Staff records, onboarding, and employment status</p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] px-5 py-3 text-white"
          >
            <Plus className="h-4 w-4" />
            Add employee
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">Total</div>
            <div className="text-3xl text-[#1a1f71]">{employees.length}</div>
          </div>
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">Onboarding</div>
            <div className="text-3xl text-amber-600">
              {employees.filter((e) => e.status === 'onboarding').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">Active</div>
            <div className="text-3xl text-green-600">
              {employees.filter((e) => e.status === 'active').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow p-5">
            <div className="text-sm text-gray-500 mb-1">On leave</div>
            <div className="text-3xl text-indigo-600">
              {employees.filter((e) => e.status === 'on_leave').length}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading employees…</div>
        ) : employees.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-12 text-center text-gray-500">
            <Users className="mx-auto mb-3 h-12 w-12 text-gray-300" />
            No employees yet. Hire from an offer on Applications, or add manually.
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Employee</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Role</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Status</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Onboarding</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#1a1f71]">{emp.fullName}</div>
                      <div className="text-xs text-gray-400">
                        {emp.employeeCode} · {emp.email}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div>{emp.jobTitle}</div>
                      <div className="text-gray-500">{emp.department}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">
                        {EMPLOYEE_STATUS_LABELS[emp.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {emp.onboardingProgress.total
                        ? `${emp.onboardingProgress.completed}/${emp.onboardingProgress.total}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          className="rounded-lg bg-blue-50 px-3 py-1.5 text-sm text-[#2563eb]"
                        >
                          Edit
                        </button>
                        {user?.role === 'super_admin' && (
                          <button
                            type="button"
                            onClick={() => void remove(emp)}
                            className="rounded-lg bg-red-50 p-1.5 text-red-600"
                            aria-label="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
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
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-4">
              <h3 className="text-xl text-[#1a1f71]">
                {editing ? 'Edit employee' : 'Add employee'}
              </h3>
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
              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ['fullName', 'Full name'],
                    ['email', 'Email'],
                    ['phone', 'Phone'],
                    ['jobTitle', 'Job title'],
                    ['department', 'Department'],
                    ['workLocation', 'Work location'],
                    ['baseSalary', 'Monthly base salary'],
                    ['currency', 'Currency'],
                    ['bankName', 'Bank name'],
                    ['bankAccount', 'Bank account'],
                    ['hourlyRate', 'Overtime hourly rate'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-sm text-gray-700">{label}</label>
                    <input
                      className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5 focus:border-[#2563eb] focus:outline-none"
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    />
                  </div>
                ))}
                <div>
                  <label className="mb-1 block text-sm text-gray-700">Employment type</label>
                  <select
                    className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                    value={form.employmentType}
                    onChange={(e) =>
                      setForm({ ...form, employmentType: e.target.value as EmploymentType })
                    }
                  >
                    {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-700">Status</label>
                  <select
                    className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as EmployeeStatus })
                    }
                  >
                    {Object.entries(EMPLOYEE_STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-700">Start date</label>
                  <input
                    type="date"
                    className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-700">Notes</label>
                <textarea
                  rows={3}
                  className="w-full rounded-xl border-2 border-gray-200 px-4 py-2.5"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              {editing && (
                <div>
                  <h4 className="mb-2 flex items-center gap-2 font-medium text-[#1a1f71]">
                    <Briefcase className="h-4 w-4" />
                    Onboarding checklist
                  </h4>
                  <ul className="space-y-2">
                    {tasks.map((task, idx) => (
                      <li
                        key={task.id || idx}
                        className="flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => toggleTask(idx)}
                          className={`rounded-full p-1 ${task.completed ? 'text-green-600' : 'text-gray-300'}`}
                          aria-label="Toggle task"
                        >
                          <CheckCircle className="h-5 w-5" />
                        </button>
                        <span
                          className={`text-sm ${task.completed ? 'text-gray-400 line-through' : 'text-gray-800'}`}
                        >
                          {task.title}
                        </span>
                      </li>
                    ))}
                    {tasks.length === 0 && (
                      <p className="text-sm text-gray-500">No onboarding tasks.</p>
                    )}
                  </ul>
                </div>
              )}

              <div className="flex gap-3 pt-2">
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
                  onClick={() => void save()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1a1f71] to-[#2563eb] py-3 text-white disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
