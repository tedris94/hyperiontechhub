'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { idstudioFetch } from '@/lib/idstudio/client'

export interface IdStudioSession {
  user: { id: string | number; email: string; fullName?: string; role?: string }
  organization: { id: string | number; name: string; slug?: string; status?: string } | null
  organizationId: string | null
  memberships: Array<{
    id: string | number
    role: string
    organization: { id: string | number; name: string } | string | number
  }>
  membershipRole: string | null
  permissions: string[]
  isPlatformAdmin: boolean
}

export function useIdStudioSession(options?: { redirect?: boolean }) {
  const router = useRouter()
  const [session, setSession] = useState<IdStudioSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const data = await idstudioFetch<IdStudioSession>('/api/idstudio/v1/me')
      setSession(data)
      setError('')
      if (options?.redirect !== false && !data.organizationId) {
        router.replace('/idstudio/onboarding')
      }
    } catch (e) {
      setSession(null)
      if (options?.redirect !== false) router.replace('/idstudio/login')
      setError(e instanceof Error ? e.message : 'Session expired')
    } finally {
      setLoading(false)
    }
  }, [options?.redirect, router])

  useEffect(() => {
    void reload()
  }, [reload])

  return { session, loading, error, reload }
}
