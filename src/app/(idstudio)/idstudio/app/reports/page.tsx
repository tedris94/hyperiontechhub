'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

export default function ReportsPage() {
  const [usage, setUsage] = useState<{ employees: { used: number }; generatedCards: { used: number }; templates: { used: number } } | null>(null)
  const [cards, setCards] = useState<Array<{ status: string }>>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      idstudioFetch<{ usage: typeof usage }>('/api/idstudio/v1/usage'),
      idstudioFetch<{ docs: Array<{ status: string }> }>('/api/idstudio/v1/cards?limit=100'),
    ])
      .then(([u, c]) => {
        setUsage(u.usage)
        setCards(c.docs || [])
      })
      .catch((e) => setError(apiErrorMessage(e)))
  }, [])

  const count = (status: string) => cards.filter((c) => c.status === status).length

  return (
    <div className="p-6 space-y-5">
      <h2 className="font-display font-bold text-xl">Reports</h2>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid md:grid-cols-4 gap-4">
        {[
          ['Employees', usage?.employees.used ?? 0],
          ['Active cards', count('ACTIVE')],
          ['Revoked cards', count('REVOKED')],
          ['Templates', usage?.templates.used ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="bg-white border rounded-2xl p-5">
            <div className="text-xs text-[#9CA3B0]">{label}</div>
            <div className="font-display font-bold text-2xl">{value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
