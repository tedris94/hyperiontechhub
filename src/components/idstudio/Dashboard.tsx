'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

type Page = 'dashboard' | 'employees' | 'designer' | 'templates' | 'brandkit' | 'generated' | 'settings' | 'reports' | 'billing'

export default function Dashboard({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const [usage, setUsage] = useState<{ employees: { used: number; limit: number }; generatedCards: { used: number }; templates: { used: number } } | null>(null)
  const [employees, setEmployees] = useState<Array<{ id: string | number; displayName: string; jobTitle?: string; employeeNumber: string }>>([])
  const [cards, setCards] = useState<Array<{ id: string | number; cardNumber: string; status: string; employee?: { displayName?: string } }>>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      idstudioFetch<{ usage: typeof usage }>('/api/idstudio/v1/usage'),
      idstudioFetch<{ docs: typeof employees }>('/api/idstudio/v1/employees?limit=5'),
      idstudioFetch<{ docs: typeof cards }>('/api/idstudio/v1/cards?limit=5'),
    ])
      .then(([u, e, c]) => {
        setUsage(u.usage)
        setEmployees(e.docs || [])
        setCards(c.docs || [])
      })
      .catch((err) => setError(apiErrorMessage(err)))
  }, [])

  const stats = [
    { label: 'Employees', value: usage?.employees.used ?? '—', hint: `Limit ${usage?.employees.limit ?? '—'}` },
    { label: 'Generated cards', value: usage?.generatedCards.used ?? '—', hint: 'Issued in this workspace' },
    { label: 'Templates', value: usage?.templates.used ?? '—', hint: 'Organization templates' },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-[#1B1C1E] text-xl">Dashboard</h2>
          <p className="text-sm text-[#9CA3B0]">Design, issue, and verify ID cards for your organization.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onNavigate('employees')} className="px-4 py-2 border rounded-xl text-sm">Add Employee</button>
          <button onClick={() => onNavigate('designer')} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold">Open Designer</button>
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid md:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-[#E2E6F0] rounded-2xl p-5">
            <div className="text-xs text-[#9CA3B0]">{s.label}</div>
            <div className="font-display font-bold text-2xl mt-1">{s.value}</div>
            <div className="text-xs text-[#9CA3B0] mt-1">{s.hint}</div>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E2E6F0] rounded-2xl p-5">
          <div className="flex justify-between mb-3">
            <h3 className="font-semibold">Recent employees</h3>
            <button onClick={() => onNavigate('employees')} className="text-xs text-[#1A2BC2]">View all</button>
          </div>
          {employees.length === 0 ? <p className="text-sm text-[#9CA3B0]">No employees yet.</p> : employees.map((e) => (
            <div key={String(e.id)} className="py-2 border-t border-[#F1F3F9] text-sm flex justify-between">
              <span>{e.displayName}</span>
              <span className="text-[#9CA3B0] font-mono text-xs">{e.employeeNumber}</span>
            </div>
          ))}
        </div>
        <div className="bg-white border border-[#E2E6F0] rounded-2xl p-5">
          <div className="flex justify-between mb-3">
            <h3 className="font-semibold">Recent cards</h3>
            <button onClick={() => onNavigate('generated')} className="text-xs text-[#1A2BC2]">View all</button>
          </div>
          {cards.length === 0 ? <p className="text-sm text-[#9CA3B0]">No cards generated yet.</p> : cards.map((c) => (
            <div key={String(c.id)} className="py-2 border-t border-[#F1F3F9] text-sm flex justify-between">
              <span>{typeof c.employee === 'object' ? c.employee?.displayName : c.cardNumber}</span>
              <span className="text-[#9CA3B0] text-xs">{c.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
