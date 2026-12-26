'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

export default function Billing() {
  const [data, setData] = useState<{
    usage?: { employees: { used: number; limit: number }; generatedCards: { used: number }; templates: { used: number } }
    subscription?: { status?: string; plan?: { name?: string; priceMonthly?: number; employeeLimit?: number } | string }
    plans?: Array<{ id: string | number; name: string; priceMonthly?: number; employeeLimit?: number }>
  } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    idstudioFetch<typeof data>('/api/idstudio/v1/billing').then(setData).catch((e) => setError(apiErrorMessage(e)))
  }, [])

  const plan = data?.subscription && typeof data.subscription.plan === 'object' ? data.subscription.plan : null

  return (
    <div className="p-6 space-y-5 max-w-3xl">
      <h2 className="font-display font-bold text-xl">Billing</h2>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="bg-white border rounded-2xl p-5 space-y-2">
        <div className="text-sm text-[#9CA3B0]">Current plan</div>
        <div className="font-display font-bold text-2xl">{plan?.name || 'Starter'}</div>
        <div className="text-sm">Status: {data?.subscription?.status || 'trialing'}</div>
        <div className="text-sm">Employees: {data?.usage?.employees.used ?? 0} / {data?.usage?.employees.limit ?? plan?.employeeLimit ?? 50}</div>
        <div className="text-sm">Cards generated: {data?.usage?.generatedCards.used ?? 0}</div>
      </div>
      <div className="bg-white border rounded-2xl p-5">
        <p className="text-sm text-[#6B7080] mb-3">Online checkout is not enabled yet. Contact Hyperion to upgrade.</p>
        <a href="mailto:hello@hyperiontechhub.com" className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm inline-block">Contact sales</a>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {(data?.plans || []).map((p) => (
          <div key={String(p.id)} className="bg-white border rounded-2xl p-4">
            <div className="font-semibold">{p.name}</div>
            <div className="text-sm text-[#6B7080]">₦{(p.priceMonthly || 0).toLocaleString()} / month · {p.employeeLimit && p.employeeLimit > 0 ? `${p.employeeLimit} employees` : 'Unlimited'}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
