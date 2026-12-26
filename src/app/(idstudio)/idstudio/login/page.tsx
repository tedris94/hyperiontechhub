'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Login from '@/components/idstudio/Login'

export default function IdStudioLoginPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  return (
    <div>
      {error ? (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-50 text-red-700 border border-red-200 px-4 py-2 rounded-xl text-sm">
          {error}
        </div>
      ) : null}
      <Login
        onLogin={async (email, password) => {
          if (!email || !password) {
            setError('Email and password required')
            return
          }
          setLoading(true)
          setError('')
          try {
            const res = await fetch('/api/users/login', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password }),
            })
            if (!res.ok) {
              const data = await res.json().catch(() => ({}))
              throw new Error(data?.errors?.[0]?.message || data?.message || data?.error || 'Login failed')
            }
            const me = await fetch('/api/idstudio/v1/me', { credentials: 'include' })
            if (me.ok) {
              const session = await me.json()
              router.push(session.organizationId ? '/idstudio/app' : '/idstudio/onboarding')
            } else {
              router.push('/idstudio/onboarding')
            }
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Login failed')
          } finally {
            setLoading(false)
          }
        }}
      />
      {loading ? (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-40">
          <div className="bg-white rounded-xl px-6 py-4 text-sm font-medium text-[#1A2BC2]">Signing in…</div>
        </div>
      ) : null}
    </div>
  )
}
