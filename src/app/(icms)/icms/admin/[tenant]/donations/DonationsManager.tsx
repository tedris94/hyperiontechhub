'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useIcmsToast } from '@/components/icms/toast'

export type DonationRow = {
  id: string
  reference: string
  donor: string
  amount: number
  fund: string
  status: string
  /** ISO date */
  date: string
}

export type WaqfOption = { id: string; title: string }

const STATUSES = ['Completed', 'Pending', 'Failed']

const naira = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n)

const fmtDate = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const badge: Record<string, string> = {
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Failed: 'bg-red-50 text-red-700 border-red-200',
}

type FormState = {
  id?: string
  donor: string
  amount: string
  fund: string
  status: string
  donatedAt: string
  reference: string
  waqfProjectId: string
}

const blankForm = (fund = 'General'): FormState => ({
  donor: '',
  amount: '',
  fund,
  status: 'Completed',
  donatedAt: new Date().toISOString().slice(0, 10),
  reference: '',
  waqfProjectId: '',
})

function csvCell(v: string | number) {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function DonationsManager({
  tenantSlug,
  donations,
  waqfProjects,
  canWaqf,
}: {
  tenantSlug: string
  donations: DonationRow[]
  waqfProjects: WaqfOption[]
  canWaqf: boolean
}) {
  const router = useRouter()
  const toast = useIcmsToast()
  const [rows, setRows] = useState(donations)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [statusFilter, setStatusFilter] = useState('all')
  const [fundFilter, setFundFilter] = useState('all')
  const [q, setQ] = useState('')
  const [form, setForm] = useState<FormState | null>(null)
  const [busy, setBusy] = useState(false)
  const [resetWaqf, setResetWaqf] = useState(false)

  useEffect(() => {
    setRows(donations)
    setSelected(new Set())
  }, [donations])

  const funds = useMemo(() => Array.from(new Set(rows.map((r) => r.fund).filter(Boolean))).sort(), [rows])

  const summary = useMemo(() => {
    const sum = (s: string) => rows.filter((r) => r.status === s).reduce((t, r) => t + r.amount, 0)
    const cnt = (s: string) => rows.filter((r) => r.status === s).length
    return {
      completed: sum('Completed'),
      completedN: cnt('Completed'),
      pending: sum('Pending'),
      pendingN: cnt('Pending'),
      failed: sum('Failed'),
      failedN: cnt('Failed'),
    }
  }, [rows])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (statusFilter === 'all' || r.status === statusFilter) &&
        (fundFilter === 'all' || r.fund === fundFilter) &&
        (!needle || `${r.donor} ${r.reference} ${r.fund}`.toLowerCase().includes(needle)),
    )
  }, [rows, statusFilter, fundFilter, q])

  const allSelected = filtered.length > 0 && filtered.every((r) => selected.has(r.id))

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  async function call(payload: Record<string, unknown>, okMsg: (r: Record<string, unknown>) => string) {
    setBusy(true)
    try {
      const res = await fetch('/api/icms/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantSlug, ...payload }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Request failed')
      toast.success(okMsg(json))
      router.refresh()
      return true
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Request failed')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form) return
    const ok = await call(
      {
        action: 'donation-save',
        id: form.id,
        waqfProjectId: form.id ? undefined : form.waqfProjectId || undefined,
        data: {
          donor: form.donor,
          amount: form.amount,
          fund: form.fund,
          status: form.status,
          donatedAt: form.donatedAt,
          reference: form.reference,
        },
      },
      () => (form.id ? 'Donation updated' : 'Donation recorded'),
    )
    if (ok) setForm(null)
  }

  function exportCsv() {
    const header = ['Reference', 'Donor', 'Amount (NGN)', 'Fund', 'Status', 'Date']
    const lines = [header.join(',')].concat(
      filtered.map((r) =>
        [r.reference || r.id, r.donor, r.amount, r.fund, r.status, r.date.slice(0, 10)].map(csvCell).join(','),
      ),
    )
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `donations-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function clear(scope: 'all' | 'pending' | 'failed') {
    const label = scope === 'all' ? 'ALL donation records' : `all ${scope} donations`
    if (scope === 'all') {
      const typed = prompt(
        `This permanently deletes ALL donation records${resetWaqf ? ' and resets every Waqf project to ₦0' : ''}.\n\nType DELETE to confirm:`,
      )
      if (typed !== 'DELETE') return
    } else if (!confirm(`Delete ${label}? This cannot be undone.`)) {
      return
    }
    await call(
      { action: 'donations-clear', scope, resetWaqf: scope === 'all' ? resetWaqf : false },
      (r) =>
        `Deleted ${r.count ?? 0} record(s)${Number(r.waqfReset) ? ` · ${r.waqfReset} Waqf project(s) reset to ₦0` : ''}`,
    )
  }

  const ids = Array.from(selected)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ['Received (completed)', naira(summary.completed), `${summary.completedN} gifts`],
          ['Pending', naira(summary.pending), `${summary.pendingN} awaiting payment`],
          ['Failed', naira(summary.failed), `${summary.failedN} unsuccessful`],
          ['Funds', String(funds.length), `${rows.length} transactions`],
        ].map(([label, value, sub]) => (
          <div key={label} className="border border-black/10 bg-white p-5">
            <p className="text-xs uppercase tracking-wider text-[color:var(--icms-warm-gray)]">{label}</p>
            <p className="icms-display mt-2 text-2xl text-[color:var(--icms-emerald)]">{value}</p>
            <p className="mt-1 text-xs text-[color:var(--icms-warm-gray)]">{sub}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="icms-btn-primary"
          onClick={() => {
            setForm(blankForm(funds[0] || 'General'))
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
          }}
        >
          Record donation
        </button>
        <button type="button" className="border border-black/15 px-4 py-2 text-sm hover:bg-black/5" onClick={exportCsv} disabled={!filtered.length}>
          Export CSV
        </button>
        <span className="mx-1 hidden h-6 w-px bg-black/10 sm:block" />
        <button type="button" disabled={busy || !summary.pendingN} className="border border-amber-300 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-40" onClick={() => void clear('pending')}>
          Clear pending
        </button>
        <button type="button" disabled={busy || !summary.failedN} className="border border-amber-300 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-40" onClick={() => void clear('failed')}>
          Clear failed
        </button>
        <button type="button" disabled={busy || !rows.length} className="border border-red-300 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40" onClick={() => void clear('all')}>
          Clear all…
        </button>
        {canWaqf ? (
          <label className="flex items-center gap-1.5 text-xs text-[color:var(--icms-warm-gray)]">
            <input type="checkbox" checked={resetWaqf} onChange={(e) => setResetWaqf(e.target.checked)} />
            also reset Waqf to ₦0 when clearing all
          </label>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input className="icms-input w-56" placeholder="Search donor, reference…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="icms-input w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="icms-input w-44" value={fundFilter} onChange={(e) => setFundFilter(e.target.value)}>
          <option value="all">All funds</option>
          {funds.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>

        {ids.length ? (
          <div className="ml-auto flex flex-wrap items-center gap-2 border border-black/10 bg-[color:var(--icms-ivory)] px-3 py-1.5 text-xs">
            <span className="font-medium">{ids.length} selected</span>
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                disabled={busy}
                className="underline-offset-2 hover:underline"
                onClick={() => void call({ action: 'donation-set-status', ids, status: s }, (r) => `${r.count} marked ${s}`)}
              >
                Mark {s}
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              className="text-red-700 hover:underline"
              onClick={() => {
                if (!confirm(`Delete ${ids.length} selected record(s)?`)) return
                void call({ action: 'donation-delete', ids }, (r) => `Deleted ${r.count} record(s)`)
              }}
            >
              Delete
            </button>
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-black/10 bg-[color:var(--icms-ivory)] text-xs uppercase tracking-wider text-[color:var(--icms-warm-gray)]">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(filtered.map((r) => r.id)))}
                  aria-label="Select all"
                />
              </th>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Donor</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Fund</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[color:var(--icms-warm-gray)]">
                  No donations match.
                </td>
              </tr>
            ) : null}
            {filtered.map((d) => (
              <tr key={d.id} className="border-t border-black/5">
                <td className="px-4 py-3">
                  <input type="checkbox" checked={selected.has(d.id)} onChange={() => toggle(d.id)} aria-label={`Select ${d.donor}`} />
                </td>
                <td className="px-4 py-3 font-mono text-xs">{d.reference || d.id}</td>
                <td className="px-4 py-3">{d.donor}</td>
                <td className="px-4 py-3 font-semibold">{naira(d.amount)}</td>
                <td className="px-4 py-3">{d.fund}</td>
                <td className="px-4 py-3">
                  <span className={`border px-2 py-0.5 text-xs ${badge[d.status] || ''}`}>{d.status}</span>
                </td>
                <td className="px-4 py-3">{fmtDate(d.date)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                  <button
                    type="button"
                    className="mr-3 font-medium text-[color:var(--icms-emerald)] hover:underline"
                    onClick={() => {
                      setForm({
                        id: d.id,
                        donor: d.donor,
                        amount: String(d.amount),
                        fund: d.fund,
                        status: d.status || 'Completed',
                        donatedAt: d.date.slice(0, 10),
                        reference: d.reference,
                        waqfProjectId: '',
                      })
                      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="font-medium text-red-700 hover:underline"
                    onClick={() => {
                      if (!confirm(`Delete the ${naira(d.amount)} donation from ${d.donor}?`)) return
                      void call({ action: 'donation-delete', ids: [d.id] }, () => 'Donation deleted')
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form ? (
        <form onSubmit={submit} className="space-y-3 border border-black/10 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[color:var(--icms-gold)]">
              {form.id ? 'Edit donation' : 'Record a donation'}
            </h2>
            <button type="button" className="text-xs text-[color:var(--icms-warm-gray)] hover:underline" onClick={() => setForm(null)}>
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Donor
              <input className="icms-input mt-1.5" required value={form.donor} onChange={(e) => setForm({ ...form, donor: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              Amount (₦)
              <input type="number" min={1} required className="icms-input mt-1.5" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              Fund
              <input className="icms-input mt-1.5" required list="donation-funds" value={form.fund} onChange={(e) => setForm({ ...form, fund: e.target.value })} />
              <datalist id="donation-funds">
                {funds.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </label>
            <label className="block text-sm font-medium">
              Status
              <select className="icms-input mt-1.5" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Date
              <input type="date" className="icms-input mt-1.5" value={form.donatedAt} onChange={(e) => setForm({ ...form, donatedAt: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              Reference (optional)
              <input className="icms-input mt-1.5" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </label>
          </div>
          {!form.id && canWaqf && waqfProjects.length ? (
            <label className="block text-sm font-medium">
              Also credit a Waqf project
              <span className="mt-0.5 block text-xs font-normal text-[color:var(--icms-warm-gray)]">
                Adds this amount to the project’s raised total (completed donations only).
              </span>
              <select className="icms-input mt-1.5" value={form.waqfProjectId} onChange={(e) => setForm({ ...form, waqfProjectId: e.target.value })}>
                <option value="">— none —</option>
                {waqfProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <button type="submit" className="icms-btn-primary" disabled={busy}>
            {busy ? 'Saving…' : form.id ? 'Save changes' : 'Record donation'}
          </button>
        </form>
      ) : null}
    </div>
  )
}
