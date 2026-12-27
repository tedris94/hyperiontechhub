import { NextResponse } from 'next/server'
import { getPayloadSingleton } from '@/lib/payload'
import { PAYLOAD_TOKEN_COOKIE } from '@/constants/payload'
import {
  SESSION_ABSOLUTE_SECONDS,
  SESSION_STARTED_COOKIE,
  sessionStartedCookieOptions,
} from '@/lib/session'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string }
    const email = body.email?.trim().toLowerCase()
    const password = body.password

    if (!email || !password) {
      return NextResponse.json({ errors: [{ message: 'Email and password are required.' }] }, { status: 400 })
    }

    const payload = await getPayloadSingleton()
    const result = await payload.login({
      collection: 'users',
      data: { email, password },
    })

    const response = NextResponse.json({
      message: 'Authentication Passed',
      ...result,
    })

    if (result.token) {
      response.cookies.set(PAYLOAD_TOKEN_COOKIE, result.token, {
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
    }

    return response
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid credentials'
    // Infrastructure failures (DB unreachable / paused, Payload failed to boot) are not
    // bad credentials — surface them honestly instead of a cryptic "open EEXIST".
    if (/EEXIST|cannot connect to postgres|EAUTHQUERY|ECONN|ETIMEDOUT|ENOTFOUND|not configured/i.test(message)) {
      console.error('[login] backend unavailable:', error)
      return NextResponse.json(
        { errors: [{ message: 'Sign-in is temporarily unavailable (the database cannot be reached). Please try again shortly.' }] },
        { status: 503 },
      )
    }
    return NextResponse.json({ errors: [{ message }] }, { status: 401 })
  }
}