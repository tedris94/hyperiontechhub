import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { applyAuthCookies } from '@/lib/idstudio/authCookies'
import { sendWelcomeEmail } from '@/lib/idstudio/emails'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      fullName?: string
      email?: string
      password?: string
    }
    const fullName = body.fullName?.trim()
    const email = body.email?.trim().toLowerCase()
    const password = body.password || ''
    if (!fullName || !email || password.length < 8) {
      return NextResponse.json(
        { error: { code: 'VALIDATION', message: 'Name, email, and a password of at least 8 characters are required.' } },
        { status: 400 },
      )
    }
    const payload = await getPayload({ config })
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs[0]) {
      return NextResponse.json(
        { error: { code: 'EMAIL_TAKEN', message: 'An account with this email already exists.' } },
        { status: 409 },
      )
    }
    await payload.create({
      collection: 'users',
      data: { email, password, fullName, role: 'tenant_member' },
      overrideAccess: true,
    })
    const login = await payload.login({
      collection: 'users',
      data: { email, password },
    })
    void sendWelcomeEmail({ to: email, name: fullName })
    const response = NextResponse.json({ ok: true, user: { email, fullName } }, { status: 201 })
    if (login.token) applyAuthCookies(response, login.token)
    return response
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Registration failed'
    return NextResponse.json({ error: { code: 'INTERNAL', message } }, { status: 500 })
  }
}
