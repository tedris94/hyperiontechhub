'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useIcmsToast } from '@/components/icms/toast'

export type WaqfRow = {
  id: string
  title: string
  summary: string
  description: string
  status: string
  progress: number
  goalAmount: number | null
  raisedAmount: number | null
  updatesText: string
}

const STATUSES = ['Active', 'Paused', 'Completed', 'Archived']

const naira = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n)

function pctOf(r: WaqfRow): number {
  const goal = r.goalAmount || 0
  if (goal > 0) return Math.min(100, Math.round(((r.raisedAmount || 0) / goal) * 100))
  return r.progress || 0
}

const badge: Record<string, string> = {
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Paused: 'bg-amber-50 text-amber-800 border-amber-200',
  Completed: 'bg-sky-50 text-sky-800 border-sky-200',
  Archived: 'bg-gray-100 text-gray-600 border-gray-200',
}

type FormState = {
  id?: string
  title: string
  summary: string
  description: string
  status: string
  goalAmount: string
  raisedAmount: string
  progress: string
  updatesText: string
}

const emptyForm: FormState = {
  title: '',
  summary: '',
  description: '',
  status: 'Active',
  goalAmount: '',
  raisedAmount: '0',
  progress: '0',
  updatesText: '',
}

export default function WaqfManager({
  tenantSlug,
  projects,
}: {
  tenantSlug: string
  projects: WaqfRow[]
}) {
  const router = useRouter()
  const toast = useIcmsToast()
  const [rows, setRows] = useState<WaqfRow[]>(projects)
  const [form, setForm] = useState<FormState | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [amounts, setAmounts] = useState<Record<string, string>>({})

  useEffect(() => setRows(projects), [projects])

  const totals = useMemo(() => {
    const live = rows.filter((r) => r.status !== 'Archived')
    const raised = live.reduce((s, r) => s + (r.raisedAmount || 0), 0)
    const goal = live.reduce((s, r) => s + (r.goalAmount || 0), 0)
    return {
      raised,
      goal,
      pct: goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0,
      active: rows.filter((r) => r.status === 'Active').length,
    }
  }, [rows])

  async function call(action: string, payload: Record<string, unknown>, okMsg: string, key: string) {
    setBusy(key)
    try {
      const res = await fetch('/api/icms/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantSlug, action, ...payload }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Request failed')
      toast.success(okMsg)
      router.refresh()
      return true
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Request failed')
      return false
    } finally {
      setBusy(null)
    }
  }

  async function remove(r: WaqfRow) {
    if (!confirm(`Delete “${r.title}”? This cannot be undone.`)) return
    setBusy(`del-${r.id}`)
    try {
      const res = await fetch(
        `/api/icms/records?collection=icms-waqf-projects&id=${encodeURIComponent(r.id)}&tenantSlug=${encodeURIComponent(tenantSlug)}`,
        { method: 'DELETE' },
      )
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setRows((prev) => prev.filter((x) => x.id !== r.id))
      toast.success('Project deleted')
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setBusy(null)
    }
  }

  async function saveForm(e: React.FormEvent) {
    e.preventDefault()
    if (!form) return
    const ok = await call(
      'waqf-save',
      {
        id: form.id,
        data: {
          title: form.title,
          summary: form.summary,
          description: form.description,
          status: form.status,
          goalAmount: form.goalAmount,
          raisedAmount: form.raisedAmount,
          progress: form.progress,
          updatesText: form.updatesText,
        },
      },
      form.id ? 'Project saved' : 'Project created',
      'save',
    )
    if (ok) setForm(null)
  }

  function openEdit(r: WaqfRow) {
    setForm({
      id: r.id,
      title: r.title,
      summary: r.summary,
      description: r.description,
      status: r.status || 'Active',
      goalAmount: r.goalAmount != null ? String(r.goalAmount) : '',
      raisedAmount: String(r.raisedAmount ?? 0),
      progress: String(r.progress ?? 0),
      updatesText: r.updatesText,
    })
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  }

  const hasGoal = Number(form?.goalAmount) > 0

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ['Total raised', naira(totals.raised)],
          ['Total goal', totals.goal ? naira(totals.goal) : '—'],
          ['Overall progress', `${totals.pct}%`],
          ['Active projects', String(totals.active)],
        ].map(([label, value]) => (
          <div key={label} className="border border-black/10 bg-white p-5">
            <p className="text-xs uppercase tracking-wider text-[color:var(--icms-warm-gray)]">{label}</p>
            <p className="icms-display mt-2 text-2xl text-[color:var(--icms-emerald)]">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="icms-btn-primary"
          onClick={() => {
            setForm({ ...emptyForm })
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
          }}
        >
          Add Waqf project
        </button>
        <button
          type="button"
          disabled={busy === 'reset-all' || rows.length === 0}
          className="border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          onClick={() => {
            if (!confirm('Reset the raised amount and progress of ALL Waqf projects to ₦0?')) return
            void call('waqf-reset', {}, 'All Waqf projects reset to ₦0', 'reset-all')
          }}
        >
          Reset all to ₦0
        </button>
      </div>

      <div className="space-y-4">
        {rows.length === 0 ? (
          <p className="border border-black/10 bg-white p-6 text-sm text-[color:var(--icms-warm-gray)]">
            No Waqf projects yet. Add your first project below.
          </p>
        ) : null}
        {rows.map((r) => {
          const pct = pctOf(r)
          const b = busy ?? ''
          return (
            <article key={r.id} className="border border-black/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="icms-display text-xl text-[color:var(--icms-forest)]">{r.title}</h2>
                  {r.summary ? (
                    <p className="mt-1 max-w-2xl text-sm text-[color:var(--icms-warm-gray)]">{r.summary}</p>
                  ) : null}
                </div>
                <span className={`border px-2.5 py-1 text-xs font-medium ${badge[r.status] || badge.Active}`}>
                  {r.status || 'Active'}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-[color:var(--icms-warm-gray)]">
                  <span>
                    Raised <strong className="text-[color:var(--icms-charcoal)]">{naira(r.raisedAmount || 0)}</strong>
                  </span>
                  <span>
                    Goal{' '}
                    <strong className="text-[color:var(--icms-charcoal)]">
                      {r.goalAmount ? naira(r.goalAmount) : 'not set'}
                    </strong>
                  </span>
                </div>
                <div className="mt-1.5 h-2 bg-[color:var(--icms-gold)]/20">
                  <div className="h-full bg-[color:var(--icms-gold)]" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1 text-xs text-[color:var(--icms-warm-gray)]">{pct}% of target</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4">
                <input
                  type="number"
                  min={1}
                  placeholder="Amount (₦)"
                  className="icms-input w-36"
                  value={amounts[r.id] || ''}
                  onChange={(e) => setAmounts((s) => ({ ...s, [r.id]: e.target.value }))}
                />
                <button
                  type="button"
                  disabled={b === `add-${r.id}` || !Number(amounts[r.id])}
                  className="border border-[color:var(--icms-emerald)] px-3 py-2 text-xs font-medium text-[color:var(--icms-emerald)] hover:bg-[color:var(--icms-emerald)]/5 disabled:opacity-50"
                  onClick={async () => {
                    const ok = await call(
                      'waqf-contribute',
                      { id: r.id, amount: Number(amounts[r.id]) },
                      `Added ${naira(Number(amounts[r.id]))} to “${r.title}”`,
                      `add-${r.id}`,
                    )
                    if (ok) setAmounts((s) => ({ ...s, [r.id]: '' }))
                  }}
                >
                  + Add contribution
                </button>
                <button
                  type="button"
                  disabled={b === `sub-${r.id}` || !Number(amounts[r.id])}
                  className="border border-black/15 px-3 py-2 text-xs font-medium hover:bg-black/5 disabled:opacity-50"
                  onClick={async () => {
                    const ok = await call(
                      'waqf-contribute',
                      { id: r.id, amount: -Math.abs(Number(amounts[r.id])) },
                      `Deducted ${naira(Math.abs(Number(amounts[r.id])))} from “${r.title}”`,
                      `sub-${r.id}`,
                    )
                    if (ok) setAmounts((s) => ({ ...s, [r.id]: '' }))
                  }}
                >
                  − Deduct
                </button>

                <span className="mx-1 hidden h-6 w-px bg-black/10 sm:block" />

                <button type="button" className="text-xs font-medium text-[color:var(--icms-emerald)] hover:underline" onClick={() => openEdit(r)}>
                  Edit
                </button>
                {r.status === 'Active' ? (
                  <button
                    type="button"
                    className="text-xs font-medium hover:underline"
                    onClick={() => void call('waqf-status', { id: r.id, status: 'Paused' }, 'Project paused', `st-${r.id}`)}
                  >
                    Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    className="text-xs font-medium hover:underline"
                    onClick={() => void call('waqf-status', { id: r.id, status: 'Active' }, 'Project activated', `st-${r.id}`)}
                  >
                    Activate
                  </button>
                )}
                {r.status !== 'Completed' ? (
                  <button
                    type="button"
                    className="text-xs font-medium hover:underline"
                    onClick={() => void call('waqf-status', { id: r.id, status: 'Completed' }, 'Marked completed', `st-${r.id}`)}
                  >
                    Mark completed
                  </button>
                ) : null}
                {r.status !== 'Archived' ? (
                  <button
                    type="button"
                    className="text-xs font-medium hover:underline"
                    onClick={() => void call('waqf-status', { id: r.id, status: 'Archived' }, 'Project archived (hidden from the public site)', `st-${r.id}`)}
                  >
                    Archive
                  </button>
                ) : null}
                <button
                  type="button"
                  className="text-xs font-medium text-amber-700 hover:underline"
                  onClick={() => {
                    if (!confirm(`Reset “${r.title}” to ₦0 raised and 0% progress?`)) return
                    void call('waqf-reset', { id: r.id }, `“${r.title}” reset to ₦0`, `reset-${r.id}`)
                  }}
                >
                  Reset to ₦0
                </button>
                <button
                  type="button"
                  disabled={b === `del-${r.id}`}
                  className="text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
                  onClick={() => void remove(r)}
                >
                  Delete
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {form ? (
        <form onSubmit={saveForm} className="space-y-3 border border-black/10 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[color:var(--icms-gold)]">
              {form.id ? 'Edit Waqf project' : 'Add Waqf project'}
            </h2>
            <button type="button" className="text-xs text-[color:var(--icms-warm-gray)] hover:underline" onClick={() => setForm(null)}>
              Cancel
            </button>
          </div>
          <label className="block text-sm font-medium">
            Title
            <input className="icms-input mt-1.5" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="block text-sm font-medium">
            Summary
            <textarea className="icms-input mt-1.5" rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </label>
          <label className="block text-sm font-medium">
            Description (shown on the public Waqf page)
            <textarea className="icms-input mt-1.5" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-medium">
              Status
              <select className="icms-input mt-1.5" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Goal (₦)
              <input type="number" min={0} className="icms-input mt-1.5" value={form.goalAmount} onChange={(e) => setForm({ ...form, goalAmount: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              Raised (₦)
              <input type="number" min={0} className="icms-input mt-1.5" value={form.raisedAmount} onChange={(e) => setForm({ ...form, raisedAmount: e.target.value })} />
            </label>
          </div>
          <label className="block text-sm font-medium">
            Progress %
            <span className="mt-0.5 block text-xs font-normal text-[color:var(--icms-warm-gray)]">
              {hasGoal ? 'Calculated automatically from Raised ÷ Goal.' : 'Set manually when no goal is entered.'}
            </span>
            <input
              type="number"
              min={0}
              max={100}
              disabled={hasGoal}
              className="icms-input mt-1.5 disabled:opacity-50"
              value={hasGoal ? String(Math.min(100, Math.round((Number(form.raisedAmount || 0) / Number(form.goalAmount)) * 100))) : form.progress}
              onChange={(e) => setForm({ ...form, progress: e.target.value })}
            />
          </label>
          <label className="block text-sm font-medium">
            Recent updates
            <span className="mt-0.5 block text-xs font-normal text-[color:var(--icms-warm-gray)]">
              One per line. Optionally prefix with a date: 2026-06-30 | Investment of first tranche completed
            </span>
            <textarea className="icms-input mt-1.5" rows={4} value={form.updatesText} onChange={(e) => setForm({ ...form, updatesText: e.target.value })} />
          </label>
          <button type="submit" className="icms-btn-primary" disabled={busy === 'save'}>
            {busy === 'save' ? 'Saving…' : form.id ? 'Save changes' : 'Create project'}
          </button>
        </form>
      ) : null}
    </div>
  )
}
