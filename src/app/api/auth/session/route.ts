import { NextResponse } from 'next/server'
import { cookies as nextCookies } from 'next/headers'
import { getCurrentUser } from '@/lib/auth'
import { PAYLOAD_TOKEN_COOKIE } from '@/constants/payload'
import { authCookieOptions, clearAuthCookieOptions, signUserToken } from '@/lib/impersonation'
import {
  SESSION_ABSOLUTE_SECONDS,
  SESSION_IDLE_SECONDS,
  SESSION_STARTED_COOKIE,
  sessionStartedCookieOptions,
} from '@/lib/session'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function clearSession(res: NextResponse) {
  res.cookies.set(PAYLOAD_TOKEN_COOKIE, '', clearAuthCookieOptions())
  res.cookies.set(SESSION_STARTED_COOKIE, '', sessionStartedCookieOptions(0))
  return res
}

/**
 * Sliding session renewal for dashboard activity.
 * Returns 401 when idle JWT is gone or the absolute 8-hour cap has been reached.
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return clearSession(NextResponse.json({ error: 'Session expired' }, { status: 401 }))
    }

    const jar = await nextCookies()
    const startedRaw = jar.get(SESSION_STARTED_COOKIE)?.value
    const started = startedRaw ? Number(startedRaw) : NaN
    const now = Math.floor(Date.now() / 1000)

    if (!Number.isFinite(started) || started <= 0) {
      // Older sessions without the started cookie: start the absolute clock now.
      const signed = await signUserToken(user as never, (user as { _sid?: string | null })._sid)
      const res = NextResponse.json({
        ok: true,
        idleSeconds: SESSION_IDLE_SECONDS,
        absoluteSeconds: SESSION_ABSOLUTE_SECONDS,
        expiresAt: signed.exp,
      })
      res.cookies.set(PAYLOAD_TOKEN_COOKIE, signed.token, authCookieOptions(SESSION_ABSOLUTE_SECONDS))
      res.cookies.set(SESSION_STARTED_COOKIE, String(now), sessionStartedCookieOptions())
      return res
    }

    if (now - started >= SESSION_ABSOLUTE_SECONDS) {
      return clearSession(
        NextResponse.json(
          { error: 'Session expired. Please sign in again.' },
          { status: 401 },
        ),
      )
    }

    const signed = await signUserToken(user as never, (user as { _sid?: string | null })._sid)
    const remainingAbsolute = Math.max(60, SESSION_ABSOLUTE_SECONDS - (now - started))
    const res = NextResponse.json({
      ok: true,
      idleSeconds: SESSION_IDLE_SECONDS,
      absoluteSeconds: SESSION_ABSOLUTE_SECONDS,
      expiresAt: signed.exp,
      absoluteEndsAt: started + SESSION_ABSOLUTE_SECONDS,
    })
    res.cookies.set(PAYLOAD_TOKEN_COOKIE, signed.token, authCookieOptions(remainingAbsolute))
    res.cookies.set(SESSION_STARTED_COOKIE, String(started), sessionStartedCookieOptions(remainingAbsolute))
    return res
  } catch (e) {
    console.error('[auth/session]', e)
    return clearSession(NextResponse.json({ error: 'Session refresh failed' }, { status: 500 }))
  }
}
