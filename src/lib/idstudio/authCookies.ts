import { NextResponse } from 'next/server'
import { PAYLOAD_TOKEN_COOKIE } from '@/constants/payload'
import {
  SESSION_ABSOLUTE_SECONDS,
  SESSION_STARTED_COOKIE,
  sessionStartedCookieOptions,
} from '@/lib/session'

export function applyAuthCookies(response: NextResponse, token: string) {
  response.cookies.set(PAYLOAD_TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_ABSOLUTE_SECONDS,
  })
  response.cookies.set(
    SESSION_STARTED_COOKIE,
    String(Math.floor(Date.now() / 1000)),
    sessionStartedCookieOptions(),
  )
  return response
}
