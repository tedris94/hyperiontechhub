'use client'

import { useEffect, useRef } from 'react'
import { SESSION_IDLE_SECONDS } from '@/lib/session'

/**
 * Renews the auth JWT while the dashboard tab is open and the user is active.
 * Idle cutoff is SESSION_IDLE_SECONDS; absolute cutoff is enforced server-side.
 */
export default function SessionKeepAlive() {
  const lastPing = useRef(0)

  useEffect(() => {
    let cancelled = false

    async function ping() {
      const now = Date.now()
      // At most once per minute even if many events fire.
      if (now - lastPing.current < 60_000) return
      lastPing.current = now
      try {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          credentials: 'include',
        })
        if (cancelled) return
        if (res.status === 401) {
          // Retry once: a click can race the previous keep-alive write.
          await new Promise((resolve) => window.setTimeout(resolve, 400))
          if (cancelled) return
          const retry = await fetch('/api/auth/session', {
            method: 'POST',
            credentials: 'include',
          })
          if (cancelled) return
          if (retry.status === 401) {
            const returnTo = `${window.location.pathname}${window.location.search}`
            window.location.href = `/login?returnTo=${encodeURIComponent(returnTo)}&message=${encodeURIComponent('Your session expired. Please sign in again.')}`
          }
        }
      } catch {
        // Network blips are ignored; the next activity or interval will retry.
      }
    }

    // Renew shortly after mount, then on a cadence under the idle window, plus on user activity.
    void ping()
    const intervalMs = Math.max(60_000, Math.floor((SESSION_IDLE_SECONDS * 1000) / 3))
    const timer = window.setInterval(() => void ping(), intervalMs)

    const onActivity = () => void ping()
    window.addEventListener('focus', onActivity)
    window.addEventListener('pointerdown', onActivity)
    window.addEventListener('keydown', onActivity)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void ping()
    })

    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener('focus', onActivity)
      window.removeEventListener('pointerdown', onActivity)
      window.removeEventListener('keydown', onActivity)
    }
  }, [])

  return null
}
