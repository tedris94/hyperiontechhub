'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

function BillingCallbackInner() {
  const params = useSearchParams()
  const router = useRouter()
  const [message, setMessage] = useState('Confirming your Paystack payment…')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const reference = params.get('reference') || params.get('trxref')
    if (!reference) {
      setFailed(true)
      setMessage('No payment reference was returned.')
      return
    }
    idstudioFetch<{ status: string; amountLabel?: string }>(
      `/api/idstudio/v1/billing/verify?reference=${encodeURIComponent(reference)}`,
    )
      .then((result) => {
        if (result.status === 'paid') {
          setMessage(`Payment confirmed${result.amountLabel ? ` for ${result.amountLabel}` : ''}. Your plan is active.`)
          window.setTimeout(() => router.replace('/idstudio/app/billing'), 1200)
        } else {
          setFailed(true)
          setMessage('Paystack did not confirm this payment. Your current plan is unchanged.')
        }
      })
      .catch((error) => {
        setFailed(true)
        setMessage(apiErrorMessage(error))
      })
  }, [params, router])

  return (
    <div className="p-6 max-w-xl">
      <div className="bg-white border rounded-2xl p-6 space-y-3">
        <h2 className="font-display font-bold text-xl">Billing confirmation</h2>
        <p className={`text-sm ${failed ? 'text-red-600' : 'text-[#3A3C42]'}`}>{message}</p>
        {failed ? (
          <button type="button" onClick={() => router.push('/idstudio/app/billing')} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm">
            Back to billing
          </button>
        ) : null}
      </div>
    </div>
  )
}

export default function BillingCallbackPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#1A2BC2]">Confirming your Paystack payment…</div>}>
      <BillingCallbackInner />
    </Suspense>
  )
}
