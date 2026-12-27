import { NextResponse } from 'next/server'
import { getPayloadSingleton } from '@/lib/payload'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { token?: string; password?: string }
    const token = body.token?.trim()
    const password = body.password

    if (!token || !password) {
      return NextResponse.json(
        { errors: [{ message: 'Reset token and new password are required.' }] },
        { status: 400 },
      )
    }
    if (password.length < 8) {
      return NextResponse.json(
        { errors: [{ message: 'Password must be at least 8 characters.' }] },
        { status: 400 },
      )
    }

    const payload = await getPayloadSingleton()
    await payload.resetPassword({
      collection: 'users',
      data: { token, password },
      overrideAccess: true,
    })

    return NextResponse.json({ message: 'Password updated. You can now sign in.' })
  } catch (error) {
    console.error('[reset-password]', error)
    return NextResponse.json(
      { errors: [{ message: 'This reset link is invalid or has expired. Request a new one.' }] },
      { status: 400 },
    )
  }
}
