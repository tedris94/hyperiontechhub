import { NextResponse } from 'next/server'
import { PAYLOAD_TOKEN_COOKIE } from '@/constants/payload'
import { IMPERSONATOR_COOKIE, clearAuthCookieOptions } from '@/lib/impersonation'
import { SESSION_STARTED_COOKIE, sessionStartedCookieOptions } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function POST() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(PAYLOAD_TOKEN_COOKIE, '', clearAuthCookieOptions())
  response.cookies.set(IMPERSONATOR_COOKIE, '', clearAuthCookieOptions())
  response.cookies.set(SESSION_STARTED_COOKIE, '', sessionStartedCookieOptions(0))
  return response
}
