'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'
import { formatNgn, yearlyMonthlyEquivalent } from '@/lib/idstudio/pricing'

type Plan = {
  id: string | number
  key?: string
  name: string
  priceMonthly?: number
  priceYearly?: number
  employeeLimit?: number
}

export default function Billing() {
  const [data, setData] = useState<{
    usage?: { employees: { used: number; limit: number }; generatedCards: { used: number }; templates: { used: number } }
    subscription?: {
      status?: string
      currentPeriodEnd?: string
      plan?: { key?: string; name?: string; priceMonthly?: number; employeeLimit?: number } | string
      metadata?: { interval?: string }
    }
    plans?: Plan[]
    paystackConfigured?: boolean
  } | null>(null)
  const [error, setError] = useState('')
  const [yearly, setYearly] = useState(false)
  const [busyKey, setBusyKey] = useState('')

  const load = () => {
    idstudioFetch<NonNullable<typeof data>>('/api/idstudio/v1/billing').then(setData).catch((e) => setError(apiErrorMessage(e)))
  }

  useEffect(() => {
    load()
    try {
      const intent = JSON.parse(sessionStorage.getItem('idstudio-plan-intent') || 'null') as { interval?: string } | null
      if (intent?.interval === 'yearly') setYearly(true)
    } catch {
      /* ignore */
    }
  }, [])

  const plan = data?.subscription && typeof data.subscription.plan === 'object' ? data.subscription.plan : null
  const currentKey = plan?.key

  const checkout = async (planKey: string) => {
    setBusyKey(planKey)
    setError('')
    try {
      const result = await idstudioFetch<{ authorizationUrl: string }>('/api/idstudio/v1/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planKey, interval: yearly ? 'yearly' : 'monthly' }),
      })
      sessionStorage.removeItem('idstudio-plan-intent')
      window.location.href = result.authorizationUrl
    } catch (e) {
      setError(apiErrorMessage(e))
      setBusyKey('')
    }
  }

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      <h2 className="font-display font-bold text-xl">Billing</h2>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="bg-white border rounded-2xl p-5 space-y-2">
        <div className="text-sm text-[#9CA3B0]">Current plan</div>
        <div className="font-display font-bold text-2xl">{plan?.name || 'Starter'}</div>
        <div className="text-sm">Status: {data?.subscription?.status || 'trialing'}</div>
        {data?.subscription?.currentPeriodEnd ? (
          <div className="text-sm">Period ends: {new Date(data.subscription.currentPeriodEnd).toLocaleDateString('en-NG')}</div>
        ) : (
          <div className="text-sm">Trial workspace — upgrade when you are ready to pay.</div>
        )}
        <div className="text-sm">Employees: {data?.usage?.employees.used ?? 0} / {data?.usage?.employees.limit ?? plan?.employeeLimit ?? 50}</div>
        <div className="text-sm">Cards generated: {data?.usage?.generatedCards.used ?? 0}</div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[#6B7080]">Pay with Paystack. Yearly billing saves 20%.</p>
        <div className="inline-flex rounded-xl border border-[#E2E6F0] bg-white p-1">
          <button type="button" onClick={() => setYearly(false)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${!yearly ? 'bg-[#1A2BC2] text-white' : 'text-[#6B7080]'}`}>Monthly</button>
          <button type="button" onClick={() => setYearly(true)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${yearly ? 'bg-[#1A2BC2] text-white' : 'text-[#6B7080]'}`}>Yearly</button>
        </div>
      </div>

      {!data?.paystackConfigured ? (
        <div className="bg-white border rounded-2xl p-5">
          <p className="text-sm text-[#6B7080] mb-3">Online checkout is waiting for Paystack keys. Contact Hyperion to upgrade.</p>
          <a href="mailto:hello@hyperiontechhub.com" className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm inline-block">Contact sales</a>
        </div>
      ) : null}

      <div className="grid md:grid-cols-3 gap-3">
        {(data?.plans || []).filter((p) => p.key !== 'enterprise' && (p.priceMonthly || 0) > 0).map((p) => {
          const amount = yearly ? Number(p.priceYearly || 0) : Number(p.priceMonthly || 0)
          const monthly = yearly ? yearlyMonthlyEquivalent(Number(p.priceYearly || 0)) : Number(p.priceMonthly || 0)
          return (
            <div key={String(p.id)} className={`bg-white border rounded-2xl p-4 ${currentKey === p.key && data?.subscription?.status === 'active' ? 'border-[#1A2BC2]' : ''}`}>
              <div className="font-semibold">{p.name}</div>
              <div className="font-display font-bold text-2xl mt-2">{formatNgn(monthly)}<span className="text-sm font-normal text-[#6B7080]">/mo</span></div>
              <div className="text-sm text-[#6B7080] mt-1">
                {yearly ? `${formatNgn(amount)} billed yearly` : `${formatNgn(amount)} / month`}
                {' · '}
                {p.employeeLimit && p.employeeLimit > 0 ? `${p.employeeLimit} employees` : 'Unlimited'}
              </div>
              <button
                type="button"
                disabled={!data?.paystackConfigured || busyKey === p.key}
                onClick={() => void checkout(String(p.key))}
                className="mt-4 w-full py-2 rounded-xl bg-[#1A2BC2] text-white text-sm font-semibold disabled:opacity-50"
              >
                {busyKey === p.key ? 'Opening Paystack…' : currentKey === p.key && data?.subscription?.status === 'active' ? 'Renew plan' : 'Pay with Paystack'}
              </button>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-[#9CA3B0]">Enterprise rollout is arranged with Hyperion Tech Hub. <a className="text-[#1A2BC2]" href="mailto:hello@hyperiontechhub.com">Talk to sales</a>.</p>
    </div>
  )
}
