'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import {
  Briefcase,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Download,
  X,
  Trash2,
  Mail,
  UserPlus,
  Plus,
  Save,
} from 'lucide-react'
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from '@/lib/applicationRef'
import type { EducationEntry, WorkEntry } from '@/lib/applicationApi'
import { useAuth } from '@/contexts/AuthContext'

type Application = {
  id: number | string
  applicationRef: string
  jobTitle: string
  fullName: string
  email: string
  phone: string
  address: string
  education: string
  experience: string
  coverLetter: string
  professionalSummary: string
  motivationStatement: string
  educationHistory: EducationEntry[]
  workHistory: WorkEntry[]
  resumeUrl: string | null
  status: ApplicationStatus
  createdAt: string
}

type JobOption = {
  id: number | string
  title: string
  status: 'active' | 'closed'
}

type CreateForm = {
  jobId: string
  fullName: string
  email: string
  phone: string
  coverLetter: string
  status: ApplicationStatus
  notifyApplicant: boolean
  notifyHr: boolean
}

interface ApplicationsViewProps {
  role: string
}

const EMPTY_CREATE: CreateForm = {
  jobId: '',
  fullName: '',
  email: '',
  phone: '',
  coverLetter: '',
  status: 'pending',
  notifyApplicant: true,
  notifyHr: true,
}

export function ApplicationsView({ role }: ApplicationsViewProps) {
  const { hasCap } = useAuth()
  const [applications, setApplications] = useState<Application[]>([])
  const [jobs, setJobs] = useState<JobOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Application | null>(null)
  const [updating, setUpdating] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [modalNotice, setModalNotice] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState<CreateForm>(EMPTY_CREATE)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const canDelete = hasCap('applications.delete')
  const canHire = hasCap('hr.manage')
  const canManageJobs = hasCap('careers.manage')
  const [hiring, setHiring] = useState(false)

  useEffect(() => {
    void fetchApplications()
    void fetchJobs()
  }, [])

  async function fetchApplications() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/admin/applications', {
        credentials: 'include',
        cache: 'no-store',
      })
      if (!response.ok) throw new Error('Could not load applications.')
      setApplications((await response.json()) as Application[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load applications.')
    } finally {
      setLoading(false)
    }
  }

  async function fetchJobs() {
    try {
      const response = await fetch('/api/admin/jobs', {
        credentials: 'include',
        cache: 'no-store',
      })
      if (!response.ok) return
      const data = (await response.json()) as JobOption[]
      setJobs(data)
      const firstActive = data.find((j) => j.status === 'active')
      if (firstActive) {
        setCreateForm((prev) =>
          prev.jobId ? prev : { ...prev, jobId: String(firstActive.id) },
        )
      }
    } catch {
      // Careers cap may be missing; create form will show empty job list.
    }
  }

  async function updateStatus(
    id: number | string,
    status: Application['status'],
    options?: { resendNotification?: boolean },
  ) {
    setUpdating(true)
    setModalError(null)
    setModalNotice(null)
    try {
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          status,
          ...(options?.resendNotification ? { resendNotification: true } : {}),
        }),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(data?.error ?? 'Failed to update status.')
      }
      const updated = (await res.json()) as Application & {
        emailSent?: boolean
        emailError?: string
      }
      const { emailSent, emailError, ...application } = updated
      setApplications((prev) =>
        prev.map((a) => (String(a.id) === String(application.id) ? application : a)),
      )
      setSelected(application)

      if (emailError) {
        setModalError(
          `Status saved, but the applicant email could not be sent: ${emailError}`,
        )
      } else if (emailSent) {
        setModalNotice(
          `Email accepted by the mail server for ${application.email}. If the applicant does not see it within a few minutes, ask them to check Spam/Promotions.`,
        )
      } else if (options?.resendNotification) {
        setModalNotice('No notification was sent for this action.')
      }
    } catch (e) {
      setModalError(e instanceof Error ? e.message : 'Failed to update status.')
    } finally {
      setUpdating(false)
    }
  }

  async function resendNotification(app: Application) {
    await updateStatus(app.id, app.status, { resendNotification: true })
  }

  async function hireAsEmployee(app: Application) {
    if (!canHire) return
    const department =
      window.prompt('Department for this hire:', 'Engineering') || 'General'
    const startDate =
      window.prompt('Start date (YYYY-MM-DD):', new Date().toISOString().slice(0, 10)) ||
      new Date().toISOString().slice(0, 10)
    setHiring(true)
    setModalError(null)
    setModalNotice(null)
    try {
      const res = await fetch('/api/admin/hr/employees/hire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          applicationId: app.id,
          department,
          startDate: new Date(startDate).toISOString(),
          jobTitle: app.jobTitle,
        }),
      })
      const data = (await res.json().catch(() => null)) as {
        error?: string
        employeeCode?: string
        id?: number | string
      } | null
      if (!res.ok) {
        throw new Error(data?.error || 'Could not create employee.')
      }
      if (app.status !== 'offer') {
        setApplications((prev) =>
          prev.map((a) => (String(a.id) === String(app.id) ? { ...a, status: 'offer' } : a)),
        )
        setSelected((prev) => (prev ? { ...prev, status: 'offer' } : prev))
      }
      setModalNotice(
        `Hired as employee ${data?.employeeCode || ''}. Welcome + HR hire emails were queued. Open HR → Employees to manage onboarding.`,
      )
    } catch (e) {
      setModalError(e instanceof Error ? e.message : 'Hire failed.')
    } finally {
      setHiring(false)
    }
  }

  async function handleDelete(app: Application) {
    if (!confirm(`Delete application from ${app.fullName}?`)) return
    try {
      const res = await fetch(`/api/admin/applications/${app.id}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(data?.error ?? 'Failed to delete application.')
      }
      setApplications((prev) => prev.filter((a) => String(a.id) !== String(app.id)))
      setSelected(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete application.')
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setCreateError(null)
    try {
      const res = await fetch('/api/admin/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          jobId: createForm.jobId,
          fullName: createForm.fullName,
          email: createForm.email,
          phone: createForm.phone,
          coverLetter: createForm.coverLetter,
          status: createForm.status,
          notifyApplicant: createForm.notifyApplicant,
          notifyHr: createForm.notifyHr,
        }),
      })
      const data = (await res.json().catch(() => null)) as
        | (Application & { error?: string; emailError?: string })
        | null
      if (!res.ok) {
        throw new Error(data?.error ?? 'Failed to create application.')
      }
      if (data && !data.error) {
        const { emailError, ...application } = data
        setApplications((prev) => [application, ...prev])
        setShowCreate(false)
        setCreateForm((prev) => ({
          ...EMPTY_CREATE,
          jobId: prev.jobId,
          notifyApplicant: true,
          notifyHr: true,
        }))
        setSelected(application)
        if (emailError) {
          setModalError(`Application saved, but email failed: ${emailError}`)
        } else {
          setModalNotice('Application created. Status emails were queued when enabled.')
        }
      }
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create application.')
    } finally {
      setCreating(false)
    }
  }

  const getStatusIcon = (status: ApplicationStatus) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-600" />
      case 'shortlisted':
        return <CheckCircle className="w-5 h-5 text-blue-600" />
      case 'interview':
        return <CheckCircle className="w-5 h-5 text-indigo-600" />
      case 'offer':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-600" />
      default:
        return <Clock className="w-5 h-5 text-gray-600" />
    }
  }

  const getStatusBadge = (status: ApplicationStatus) => {
    const styles: Record<ApplicationStatus, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      shortlisted: 'bg-blue-100 text-blue-800',
      interview: 'bg-indigo-100 text-indigo-800',
      offer: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
    }
    return styles[status] ?? 'bg-gray-100 text-gray-800'
  }

  const activeJobs = jobs.filter((j) => j.status === 'active')

  return (
    <DashboardLayout title="Applications Management" role={role}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl text-[#1a1f71] mb-2">Job Applications</h2>
            <p className="text-gray-600">
              Create applications manually or review candidates from the careers form
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canManageJobs && (
              <Link
                href="/dashboard/careers"
                className="inline-flex items-center gap-2 rounded-xl border border-[#1a1f71] px-4 py-3 text-sm text-[#1a1f71] hover:bg-slate-50"
              >
                <Briefcase className="w-4 h-4" />
                Manage jobs
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setCreateError(null)
                setShowCreate(true)
              }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#1a1f71] to-[#2563eb] text-white rounded-xl hover:shadow-lg transition-all"
            >
              <Plus className="w-5 h-5" />
              New application
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="text-gray-600 text-sm mb-2">Total</div>
            <div className="text-3xl text-[#1a1f71]">{applications.length}</div>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="text-gray-600 text-sm mb-2">Pending</div>
            <div className="text-3xl text-yellow-600">
              {applications.filter((a) => a.status === 'pending').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="text-gray-600 text-sm mb-2">Shortlisted</div>
            <div className="text-3xl text-blue-600">
              {applications.filter((a) => a.status === 'shortlisted').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="text-gray-600 text-sm mb-2">Interview</div>
            <div className="text-3xl text-indigo-600">
              {applications.filter((a) => a.status === 'interview').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="text-gray-600 text-sm mb-2">Offer</div>
            <div className="text-3xl text-green-600">
              {applications.filter((a) => a.status === 'offer').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="text-gray-600 text-sm mb-2">Rejected</div>
            <div className="text-3xl text-red-600">
              {applications.filter((a) => a.status === 'rejected').length}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-500">Loading applications...</div>
          </div>
        ) : applications.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <div className="text-gray-500 mb-4">No applications yet</div>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1a1f71] text-white rounded-xl text-sm"
            >
              <Plus className="w-4 h-4" />
              Create first application
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 text-gray-600 text-sm font-medium">Applicant</th>
                    <th className="text-left py-4 px-6 text-gray-600 text-sm font-medium">Position</th>
                    <th className="text-left py-4 px-6 text-gray-600 text-sm font-medium">Email</th>
                    <th className="text-left py-4 px-6 text-gray-600 text-sm font-medium">Phone</th>
                    <th className="text-left py-4 px-6 text-gray-600 text-sm font-medium">Applied On</th>
                    <th className="text-left py-4 px-6 text-gray-600 text-sm font-medium">Status</th>
                    <th className="text-left py-4 px-6 text-gray-600 text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="text-[#1a1f71] font-medium">{app.fullName}</div>
                        {app.applicationRef && (
                          <div className="text-xs text-gray-400 mt-0.5">{app.applicationRef}</div>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-[#1a1f71]">{app.jobTitle || 'N/A'}</div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-gray-600 text-sm">{app.email}</div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-gray-600 text-sm">{app.phone}</div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-gray-600 text-sm">
                          {new Date(app.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(app.status)}
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(app.status)}`}
                          >
                            {APPLICATION_STATUS_LABELS[app.status] ?? app.status}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setModalError(null)
                              setModalNotice(null)
                              setSelected(app)
                            }}
                            className="p-2 text-[#2563eb] hover:bg-blue-50 rounded-lg transition-colors"
                            title="View application"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {app.resumeUrl && (
                            <a
                              href={app.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Download resume"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-5 flex items-center justify-between rounded-t-3xl">
              <h3 className="text-xl text-[#1a1f71]">New application</h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="p-6 space-y-4">
              {createError && (
                <div className="rounded-lg border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {createError}
                </div>
              )}
              {jobs.length === 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  No jobs loaded.{' '}
                  {canManageJobs ? (
                    <Link href="/dashboard/careers" className="underline font-medium">
                      Create a job posting first
                    </Link>
                  ) : (
                    'Ask an admin with Careers access to post a job.'
                  )}
                </div>
              )}
              <label className="block text-sm">
                <span className="text-gray-700 font-medium">Job</span>
                <select
                  required
                  value={createForm.jobId}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, jobId: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5"
                >
                  <option value="">Select job…</option>
                  {(activeJobs.length ? activeJobs : jobs).map((job) => (
                    <option key={job.id} value={String(job.id)}>
                      {job.title}
                      {job.status === 'closed' ? ' (closed)' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-gray-700 font-medium">Full name</span>
                <input
                  required
                  value={createForm.fullName}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5"
                />
              </label>
              <label className="block text-sm">
                <span className="text-gray-700 font-medium">Email</span>
                <input
                  required
                  type="email"
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5"
                />
              </label>
              <label className="block text-sm">
                <span className="text-gray-700 font-medium">Phone</span>
                <input
                  required
                  value={createForm.phone}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5"
                />
              </label>
              <label className="block text-sm">
                <span className="text-gray-700 font-medium">Cover letter</span>
                <textarea
                  rows={4}
                  value={createForm.coverLetter}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, coverLetter: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5"
                />
              </label>
              <label className="block text-sm">
                <span className="text-gray-700 font-medium">Initial status</span>
                <select
                  value={createForm.status}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      status: e.target.value as ApplicationStatus,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5"
                >
                  {(Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]).map(
                    (status) => (
                      <option key={status} value={status}>
                        {APPLICATION_STATUS_LABELS[status]}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <div className="flex flex-col gap-2 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={createForm.notifyApplicant}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        notifyApplicant: e.target.checked,
                      }))
                    }
                  />
                  Email applicant (apply / status template)
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={createForm.notifyHr}
                    onChange={(e) =>
                      setCreateForm((prev) => ({ ...prev, notifyHr: e.target.checked }))
                    }
                  />
                  Notify HR (new application — pending only)
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !createForm.jobId}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1a1f71] px-5 py-2.5 text-sm text-white disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {creating ? 'Saving…' : 'Create application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-6 flex items-center justify-between rounded-t-3xl">
              <div>
                <h3 className="text-xl text-[#1a1f71]">{selected.fullName}</h3>
                <p className="text-sm text-gray-500">{selected.jobTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {modalError && (
                <div className="rounded-lg border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {modalError}
                </div>
              )}
              {modalNotice && (
                <div className="rounded-lg border-2 border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                  {modalNotice}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={updating || selected.status === 'shortlisted'}
                  onClick={() => void updateStatus(selected.id, 'shortlisted')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <CheckCircle className="h-4 w-4" />
                  Shortlist
                </button>
                <button
                  type="button"
                  disabled={updating || selected.status === 'interview'}
                  onClick={() => void updateStatus(selected.id, 'interview')}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <CheckCircle className="h-4 w-4" />
                  Interview
                </button>
                <button
                  type="button"
                  disabled={updating || selected.status === 'offer'}
                  onClick={() => void updateStatus(selected.id, 'offer')}
                  className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckCircle className="h-4 w-4" />
                  Offer
                </button>
                {canHire && (
                  <button
                    type="button"
                    disabled={updating || hiring}
                    onClick={() => void hireAsEmployee(selected)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0D0D52] px-4 py-2 text-sm text-white hover:bg-[#1A2BC2] disabled:opacity-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    {hiring ? 'Hiring…' : 'Hire to HR'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={updating || selected.status === 'rejected'}
                  onClick={() => void updateStatus(selected.id, 'rejected')}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => void resendNotification(selected)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#2563eb] px-4 py-2 text-sm text-[#2563eb] hover:bg-blue-50 disabled:opacity-50"
                >
                  <Mail className="h-4 w-4" />
                  Resend email
                </button>
                <button
                  type="button"
                  disabled={updating || selected.status === 'pending'}
                  onClick={() => void updateStatus(selected.id, 'pending')}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  <Clock className="h-4 w-4" />
                  Mark pending
                </button>
                {selected.resumeUrl && (
                  <a
                    href={selected.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#2563eb] px-4 py-2 text-sm text-[#2563eb] hover:bg-blue-50"
                  >
                    <Download className="h-4 w-4" />
                    Download CV file
                  </a>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(selected)}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                )}
              </div>

              <section className="rounded-xl bg-slate-50 p-4 text-sm space-y-1">
                {selected.applicationRef && (
                  <p>
                    <span className="font-medium text-gray-700">Reference:</span>{' '}
                    {selected.applicationRef}
                  </p>
                )}
                <p>
                  <span className="font-medium text-gray-700">Email:</span> {selected.email}
                </p>
                <p>
                  <span className="font-medium text-gray-700">Phone:</span> {selected.phone}
                </p>
                <p>
                  <span className="font-medium text-gray-700">Address:</span> {selected.address || '—'}
                </p>
                <p>
                  <span className="font-medium text-gray-700">Applied:</span>{' '}
                  {new Date(selected.createdAt).toLocaleString()}
                </p>
              </section>

              {(selected.educationHistory.length > 0 || selected.education) && (
                <section>
                  <h4 className="font-semibold text-[#1a1f71] mb-3">Education</h4>
                  {selected.educationHistory.length > 0 ? (
                    <ul className="space-y-3">
                      {selected.educationHistory.map((edu, i) => (
                        <li key={i} className="rounded-xl border border-gray-200 p-4 text-sm">
                          <p className="font-medium text-[#1a1f71]">
                            {edu.qualification} — {edu.institution}
                          </p>
                          <p className="text-gray-600">
                            {[
                              edu.fieldOfStudy,
                              edu.startYear && edu.endYear
                                ? `${edu.startYear} – ${edu.endYear}`
                                : edu.startYear || edu.endYear,
                              edu.grade ? `Grade: ${edu.grade}` : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-slate-50 p-4 rounded-xl">
                      {selected.education}
                    </pre>
                  )}
                </section>
              )}

              {(selected.workHistory.length > 0 || selected.experience) && (
                <section>
                  <h4 className="font-semibold text-[#1a1f71] mb-3">Work experience</h4>
                  {selected.workHistory.length > 0 ? (
                    <ul className="space-y-3">
                      {selected.workHistory.map((work, i) => (
                        <li key={i} className="rounded-xl border border-gray-200 p-4 text-sm">
                          <p className="font-medium text-[#1a1f71]">
                            {work.jobTitle} — {work.company}
                          </p>
                          <p className="text-gray-600">
                            {[
                              work.location,
                              work.current
                                ? `${work.startDate || ''} – Present`
                                : [work.startDate, work.endDate].filter(Boolean).join(' – '),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                          {work.description && (
                            <p className="mt-2 text-gray-700 whitespace-pre-wrap">
                              {work.description}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-slate-50 p-4 rounded-xl">
                      {selected.experience}
                    </pre>
                  )}
                </section>
              )}

              <section>
                <h4 className="font-semibold text-[#1a1f71] mb-3">Cover letter</h4>
                {selected.professionalSummary || selected.motivationStatement ? (
                  <div className="space-y-4 text-sm">
                    {selected.professionalSummary && (
                      <div className="rounded-xl border border-gray-200 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                          Professional summary
                        </p>
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {selected.professionalSummary}
                        </p>
                      </div>
                    )}
                    {selected.motivationStatement && (
                      <div className="rounded-xl border border-gray-200 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                          Why this role
                        </p>
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {selected.motivationStatement}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-slate-50 p-4 rounded-xl">
                    {selected.coverLetter || '—'}
                  </pre>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
