import { NextResponse } from 'next/server'
import { getPayloadSingleton } from '@/lib/payload'
import { sendMail } from '@/lib/mail'
import { emailSiteUrl, renderEmail, resolveEmailBrand, salutation } from '@/lib/email/layout'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const GENERIC_OK = {
  message: 'If an account exists for that email, a password reset link has been sent.',
}

function siteOrigin(request: Request): string {
  const configured = emailSiteUrl()
  if (configured) return configured
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  const proto = request.headers.get('x-forwarded-proto') || 'https'
  return host ? `${proto}://${host}` : new URL(request.url).origin
}

export async function POST(request: Request) {
  let email = ''
  try {
    const body = (await request.json()) as { email?: string }
    email = body.email?.trim().toLowerCase() || ''
  } catch {
    // fall through to validation below
  }

  if (!email) {
    return NextResponse.json({ errors: [{ message: 'Email is required.' }] }, { status: 400 })
  }

  try {
    const payload = await getPayloadSingleton()
    // disableEmail: we send the message ourselves via the shared SMTP helper, because
    // no Payload email adapter is configured on dedicated (cPanel) deployments.
    const token = await payload.forgotPassword({
      collection: 'users',
      data: { email },
      disableEmail: true,
    })

    if (token) {
      const link = `${siteOrigin(request)}/reset-password?token=${encodeURIComponent(token)}`
      const brand = resolveEmailBrand()
      const { html, text } = renderEmail({
        brand,
        preheader: 'Use this link within 1 hour to choose a new password.',
        title: 'Reset your password',
        greeting: salutation(),
        blocks: [
          {
            type: 'p',
            text: `We received a request to reset the password for the ${brand.name} account registered to ${email}.`,
          },
          { type: 'button', label: 'Choose a new password', url: link },
          { type: 'callout', tone: 'warn', text: 'This link expires in 1 hour and can only be used once.' },
          { type: 'link', label: 'Button not working? Copy and paste this link into your browser:', url: link },
          {
            type: 'note',
            text: 'If you did not request a password reset, you can safely ignore this email — your password will stay the same.',
          },
        ],
        footerNote: 'You received this email because a password reset was requested for your account.',
      })
      const result = await sendMail({
        to: email,
        subject: `Reset your ${brand.name} password`,
        text,
        html,
      })
      if (result.skipped) {
        console.warn('[forgot-password] SMTP not configured — reset email was not sent.')
      }
    }
  } catch (error) {
    // Never reveal whether the account exists; just log.
    console.error('[forgot-password]', error)
  }

  return NextResponse.json(GENERIC_OK)
}
