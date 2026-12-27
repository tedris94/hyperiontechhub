'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CreditCard,
  Layers,
  PenTool,
  Plus,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

type Page = 'dashboard' | 'employees' | 'designer' | 'templates' | 'brandkit' | 'generated' | 'settings' | 'reports' | 'billing'

type Usage = {
  employees: { used: number; limit: number }
  generatedCards: { used: number }
  templates: { used: number }
}

type EmployeeRow = {
  id: string | number
  displayName: string
  jobTitle?: string
  employeeNumber: string
  status?: string
}

type CardRow = {
  id: string | number
  cardNumber: string
  status: string
  employee?: { displayName?: string; employeeNumber?: string } | string | number
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'ID'
}

function statusTone(status: string) {
  const value = status.toUpperCase()
  if (value === 'ACTIVE' || value === 'ISSUED') return 'bg-emerald-50 text-emerald-700'
  if (value === 'REVOKED' || value === 'EXPIRED') return 'bg-red-50 text-red-700'
  return 'bg-slate-100 text-slate-600'
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const router = useRouter()
  const [usage, setUsage] = useState<Usage | null>(null)
  const [employees, setEmployees] = useState<EmployeeRow[]>([])
  const [cards, setCards] = useState<CardRow[]>([])
  const [orgName, setOrgName] = useState('your workspace')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      idstudioFetch<{ usage: Usage }>('/api/idstudio/v1/usage'),
      idstudioFetch<{ docs: EmployeeRow[] }>('/api/idstudio/v1/employees?limit=6'),
      idstudioFetch<{ docs: CardRow[] }>('/api/idstudio/v1/cards?limit=6'),
      idstudioFetch<{ organization?: { name?: string } | null }>('/api/idstudio/v1/me'),
    ])
      .then(([u, e, c, me]) => {
        setUsage(u.usage)
        setEmployees(e.docs || [])
        setCards(c.docs || [])
        if (me.organization?.name) setOrgName(me.organization.name)
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  const employeeLimit = usage?.employees.limit ?? 0
  const employeeUsed = usage?.employees.used ?? 0
  const capacity = employeeLimit > 0 && employeeLimit < 1_000_000 ? Math.min(100, Math.round((employeeUsed / employeeLimit) * 100)) : 0
  const remaining = employeeLimit > 0 && employeeLimit < 1_000_000 ? Math.max(0, employeeLimit - employeeUsed) : null

  const stats = useMemo(() => [
    {
      label: 'Employees',
      value: usage?.employees.used ?? '—',
      hint: remaining == null ? 'Workspace roster' : `${remaining} seats left of ${employeeLimit}`,
      icon: Users,
      tone: 'bg-[#EEF1FF] text-[#1A2BC2]',
    },
    {
      label: 'Generated cards',
      value: usage?.generatedCards.used ?? '—',
      hint: 'Issued in this workspace',
      icon: CreditCard,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Templates',
      value: usage?.templates.used ?? '—',
      hint: 'Ready to print from',
      icon: Layers,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Roster capacity',
      value: remaining == null ? 'Unlimited' : `${capacity}%`,
      hint: remaining == null ? 'No employee cap' : 'Used against plan limit',
      icon: ShieldCheck,
      tone: 'bg-sky-50 text-sky-700',
    },
  ], [capacity, employeeLimit, remaining, usage])

  const setup = [
    { done: (usage?.employees.used ?? 0) > 0, label: 'Add employees', page: 'employees' as Page },
    { done: (usage?.templates.used ?? 0) > 0, label: 'Prepare a template', page: 'templates' as Page },
    { done: (usage?.generatedCards.used ?? 0) > 0, label: 'Issue the first card', page: 'generated' as Page },
  ]
  const setupDone = setup.filter((step) => step.done).length

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0D0D52] via-[#1A2BC2] to-[#4F6AFF] p-5 text-white shadow-lg shadow-[#1A2BC2]/20 sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm text-white/70">{greeting()}</p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{orgName}</h2>
            <p className="mt-2 hidden text-sm text-white/75 sm:block sm:text-base">
              Design, issue, and verify ID cards from one workspace. Keep people, templates, and print jobs in sync.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigate('employees')}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/15"
            >
              <Plus className="h-4 w-4" />
              Add employee
            </button>
            <button
              type="button"
              onClick={() => onNavigate('designer')}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#1A2BC2] hover:bg-[#EEF1FF]"
            >
              <PenTool className="h-4 w-4" />
              Open designer
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : null}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <article key={stat.label} className="rounded-2xl border border-[#E2E6F0] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#9CA3B0]">{stat.label}</p>
                  <p className="font-display mt-2 text-3xl font-bold text-[#1B1C1E]">
                    {loading ? <span className="inline-block h-8 w-16 animate-pulse rounded-lg bg-[#EEF1FF]" /> : stat.value}
                  </p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#6B7080]">{stat.hint}</p>
              {stat.label === 'Employees' && employeeLimit > 0 && employeeLimit < 1_000_000 ? (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EEF1FF]">
                  <div className="h-full rounded-full bg-[#1A2BC2]" style={{ width: `${capacity}%` }} />
                </div>
              ) : null}
            </article>
          )
        })}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Manage people', desc: 'Directory, photos, CSV import', page: 'employees' as Page, icon: Users },
          { label: 'Design a card', desc: 'Open the visual editor', page: 'designer' as Page, icon: PenTool },
          { label: 'Issue cards', desc: 'Generate, print, export', page: 'generated' as Page, icon: CreditCard },
          { label: 'Verify identity', desc: 'Scan or enter a QR token', page: 'generated' as Page, icon: QrCode, href: '/idstudio/verify' },
        ].map((action) => {
          const Icon = action.icon
          return (
            <button
              key={action.label}
              type="button"
              onClick={() => {
                if (action.href) router.push(action.href)
                else onNavigate(action.page)
              }}
              className="flex items-start gap-3 rounded-2xl border border-[#E2E6F0] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#C8D0F5] hover:shadow-md"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FB] text-[#1A2BC2]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#1B1C1E]">{action.label}</p>
                  <ArrowRight className="h-4 w-4 text-[#9CA3B0]" />
                </div>
                <p className="mt-1 text-xs text-[#6B7080]">{action.desc}</p>
              </div>
            </button>
          )
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-2xl border border-[#E2E6F0] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#1B1C1E]">Recent employees</h3>
              <p className="text-xs text-[#9CA3B0]">Latest people added to the roster</p>
            </div>
            <button type="button" onClick={() => onNavigate('employees')} className="text-xs font-semibold text-[#1A2BC2]">
              View all
            </button>
          </div>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-[#F4F6FB]" />
              ))}
            </div>
          ) : employees.length === 0 ? (
            <div className="rounded-2xl bg-[#F8F9FC] px-4 py-8 text-center">
              <p className="text-sm font-medium text-[#1B1C1E]">No employees yet</p>
              <p className="mt-1 text-xs text-[#9CA3B0]">Add people to start issuing cards.</p>
              <button
                type="button"
                onClick={() => onNavigate('employees')}
                className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#1A2BC2] px-4 text-sm font-semibold text-white"
              >
                Add employee
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F1F3F9]">
              {employees.map((employee) => (
                <li key={String(employee.id)} className="flex items-center gap-3 py-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF1FF] text-xs font-bold text-[#1A2BC2]">
                    {initials(employee.displayName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1B1C1E]">{employee.displayName}</p>
                    <p className="truncate text-xs text-[#9CA3B0]">{employee.jobTitle || 'Team member'}</p>
                  </div>
                  <span className="font-mono text-[11px] text-[#6B7080]">{employee.employeeNumber}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-2xl border border-[#E2E6F0] bg-white p-5 shadow-sm">
          <CardList loading={loading} cards={cards} onNavigate={onNavigate} />
        </article>

        <article className="rounded-2xl border border-[#E2E6F0] bg-white p-5 shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#1B1C1E]">Workspace setup</h3>
              <p className="text-xs text-[#9CA3B0]">{setupDone} of 3 steps complete</p>
            </div>
            <span className="rounded-full bg-[#EEF1FF] px-2.5 py-1 text-[11px] font-semibold text-[#1A2BC2]">
              {Math.round((setupDone / 3) * 100)}%
            </span>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#EEF1FF]">
            <div className="h-full rounded-full bg-[#1A2BC2]" style={{ width: `${(setupDone / 3) * 100}%` }} />
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {setup.map((step) => (
              <li key={step.label}>
                <button
                  type="button"
                  onClick={() => onNavigate(step.page)}
                  className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left hover:bg-[#F8F9FC]"
                >
                  <span className="flex items-center gap-2 text-sm text-[#1B1C1E]">
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      step.done ? 'bg-emerald-500 text-white' : 'bg-[#EEF1FF] text-[#1A2BC2]'
                    }`}>
                      {step.done ? '✓' : ''}
                    </span>
                    {step.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#9CA3B0]" />
                </button>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  )
}

function CardList({
  loading,
  cards,
  onNavigate,
}: {
  loading: boolean
  cards: CardRow[]
  onNavigate: (page: Page) => void
}) {
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1B1C1E]">Recent cards</h3>
          <p className="text-xs text-[#9CA3B0]">Latest issued credentials</p>
        </div>
        <button type="button" onClick={() => onNavigate('generated')} className="text-xs font-semibold text-[#1A2BC2]">
          View all
        </button>
      </div>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-[#F4F6FB]" />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="rounded-2xl bg-[#F8F9FC] px-4 py-8 text-center">
          <p className="text-sm font-medium text-[#1B1C1E]">No cards generated yet</p>
          <p className="mt-1 text-xs text-[#9CA3B0]">Issue a card once people and a template are ready.</p>
          <button
            type="button"
            onClick={() => onNavigate('generated')}
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#1A2BC2] px-4 text-sm font-semibold text-white"
          >
            Generate card
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[#F1F3F9]">
          {cards.map((card) => {
            const name = typeof card.employee === 'object' ? card.employee?.displayName || card.cardNumber : card.cardNumber
            return (
              <li key={String(card.id)} className="flex items-center gap-3 py-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FB] text-[#1A2BC2]">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#1B1C1E]">{name}</p>
                  <p className="truncate font-mono text-[11px] text-[#9CA3B0]">{card.cardNumber}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusTone(card.status)}`}>
                  {card.status}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
