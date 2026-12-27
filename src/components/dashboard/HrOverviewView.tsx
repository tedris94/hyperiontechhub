'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DashboardLayout } from './DashboardLayout'
import {
  ArrowRight,
  Banknote,
  Briefcase,
  Calendar,
  Clock,
  Star,
  Users,
} from 'lucide-react'

type Stats = {
  employees: number
  onboarding: number
  active: number
  onLeave: number
  pendingLeave: number
  openClocks: number
  draftReviews: number
  draftPayroll: number
}

export function HrOverviewView({ role }: { role: string }) {
  const [stats, setStats] = useState<Stats>({
    employees: 0,
    onboarding: 0,
    active: 0,
    onLeave: 0,
    pendingLeave: 0,
    openClocks: 0,
    draftReviews: 0,
    draftPayroll: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void (async () => {
      try {
        const [empRes, leaveRes, attRes, revRes, payRes] = await Promise.all([
          fetch('/api/admin/hr/employees', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/admin/hr/leave', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/admin/hr/attendance', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/admin/hr/reviews', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/admin/hr/payroll', { credentials: 'include', cache: 'no-store' }),
        ])
        if (empRes.ok) {
          const employees = (await empRes.json()) as Array<{ status: string }>
          setStats((s) => ({
            ...s,
            employees: employees.length,
            onboarding: employees.filter((e) => e.status === 'onboarding').length,
            active: employees.filter((e) => e.status === 'active').length,
            onLeave: employees.filter((e) => e.status === 'on_leave').length,
          }))
        }
        if (leaveRes.ok) {
          const leaves = (await leaveRes.json()) as Array<{ status: string }>
          setStats((s) => ({
            ...s,
            pendingLeave: leaves.filter((l) => l.status === 'pending').length,
          }))
        }
        if (attRes.ok) {
          const rows = (await attRes.json()) as Array<{ status: string }>
          setStats((s) => ({
            ...s,
            openClocks: rows.filter((r) => r.status === 'open').length,
          }))
        }
        if (revRes.ok) {
          const rows = (await revRes.json()) as Array<{ status: string }>
          setStats((s) => ({
            ...s,
            draftReviews: rows.filter((r) => r.status === 'draft').length,
          }))
        }
        if (payRes.ok) {
          const data = (await payRes.json()) as { runs: Array<{ status: string }> }
          setStats((s) => ({
            ...s,
            draftPayroll: (data.runs || []).filter((r) => r.status === 'draft').length,
          }))
        }
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  return (
    <DashboardLayout title="HR" role={role}>
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl text-[#1a1f71] mb-2">People & HR</h2>
          <p className="text-gray-600 max-w-2xl">
            Hire, onboard, clock attendance, review performance, and run payroll for Hyperion
            staff.
          </p>
        </div>

        {loading ? (
          <div className="text-gray-500">Loading HR overview…</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Employees', value: stats.employees, color: 'text-[#1a1f71]' },
              { label: 'Active', value: stats.active, color: 'text-green-600' },
              { label: 'Open clocks', value: stats.openClocks, color: 'text-amber-600' },
              { label: 'Pending leave', value: stats.pendingLeave, color: 'text-rose-600' },
              { label: 'Onboarding', value: stats.onboarding, color: 'text-amber-600' },
              { label: 'On leave', value: stats.onLeave, color: 'text-indigo-600' },
              { label: 'Draft reviews', value: stats.draftReviews, color: 'text-blue-600' },
              { label: 'Draft payroll', value: stats.draftPayroll, color: 'text-violet-600' },
            ].map((card) => (
              <div key={card.label} className="rounded-2xl bg-white p-5 shadow">
                <div className="text-sm text-gray-500 mb-1">{card.label}</div>
                <div className={`text-3xl ${card.color}`}>{card.value}</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              href: '/dashboard/hr/employees',
              icon: Users,
              title: 'Employees',
              desc: 'Records, salary, onboarding checklists',
            },
            {
              href: '/dashboard/hr/leave',
              icon: Calendar,
              title: 'Leave',
              desc: 'Requests, approvals, notifications',
            },
            {
              href: '/dashboard/hr/attendance',
              icon: Clock,
              title: 'Attendance',
              desc: 'Clock in/out and missing punch flags',
            },
            {
              href: '/dashboard/hr/reviews',
              icon: Star,
              title: 'Performance reviews',
              desc: 'Ratings, feedback, acknowledgement',
            },
            {
              href: '/dashboard/hr/payroll',
              icon: Banknote,
              title: 'Payroll',
              desc: 'Runs, payslips, overtime from attendance',
            },
            {
              href: '/dashboard/careers',
              icon: Briefcase,
              title: 'Job postings',
              desc: 'Create and manage open roles',
            },
            {
              href: '/dashboard/applications',
              icon: Briefcase,
              title: 'Applications & hire',
              desc: 'Create applications, pipeline, hire to HR',
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl bg-white p-6 shadow transition hover:shadow-lg"
            >
              <item.icon className="mb-3 h-8 w-8 text-[#2563eb]" />
              <h3 className="text-lg text-[#1a1f71] mb-1">{item.title}</h3>
              <p className="text-sm text-gray-600 mb-4">{item.desc}</p>
              <span className="inline-flex items-center text-sm font-medium text-[#2563eb]">
                Open <ArrowRight className="ml-1 h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
