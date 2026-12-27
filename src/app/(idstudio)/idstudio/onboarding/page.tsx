'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Onboarding from '@/components/idstudio/Onboarding'

export default function IdStudioOnboardingPage() {
  const router = useRouter()
  const [error, setError] = useState('')

  return (
    <div>
      {error ? (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-50 text-red-700 border border-red-200 px-4 py-2 rounded-xl text-sm">
          {error}
        </div>
      ) : null}
      <Onboarding
        onComplete={async (payload) => {
          setError('')
          try {
            const res = await fetch('/api/idstudio/v1/organizations', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            })
            const data = await res.json().catch(() => ({}))
            if (!res.ok) throw new Error(data?.error?.message || 'Could not create organization')
            if (payload.primaryColor) {
              await fetch('/api/idstudio/v1/brand', {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  primaryColor: payload.primaryColor,
                  secondaryColor: payload.secondaryColor,
                  accentColor: payload.accentColor,
                }),
              })
            }
            sessionStorage.removeItem('idstudio-org-draft')
            const intent = sessionStorage.getItem('idstudio-plan-intent')
            router.push(intent ? '/idstudio/app/billing' : '/idstudio/app')
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not create organization')
            throw e
          }
        }}
        onNavigate={(view) => {
          if (view === 'app') router.push('/idstudio/app')
          else if (view === 'login') router.push('/idstudio/login')
          else router.push('/idstudio')
        }}
      />
    </div>
  )
}
