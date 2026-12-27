import nodemailer from 'nodemailer'
import type SMTPTransport from 'nodemailer/lib/smtp-transport'
import { resolveEmailBrand } from '@/lib/email/layout'

export type SendMailOptions = {
  to: string | string[]
  subject: string
  text: string
  html?: string
  from?: string
  replyTo?: string
  attachments?: Array<{ filename: string; content: Buffer | Uint8Array; contentType?: string }>
}

function smtpPassword(): string | undefined {
  return process.env.SMTP_PASSWORD?.trim() || process.env.SMTP_PASS?.trim() || undefined
}

export function getSmtpTransporter() {
  const host = process.env.SMTP_HOST?.trim() || 'premium186.web-hosting.com'
  const port = Number(process.env.SMTP_PORT || 465)
  const user = process.env.SMTP_USER?.trim()
  const pass = smtpPassword()
  if (!user || !pass) return null
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  } satisfies SMTPTransport.Options)
}

export function defaultFromAddress(preferCareers = false): string {
  if (preferCareers) {
    const careers =
      process.env.SMTP_FROM_CAREERS?.trim() ||
      process.env.SMTP_FROM?.trim() ||
      process.env.EMAIL_FROM?.trim()
    if (careers) return careers
  }
  const brandName = resolveEmailBrand().name
  return (
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    (process.env.SMTP_USER
      ? `"${brandName}" <${process.env.SMTP_USER}>`
      : `${brandName} <noreply@hyperiontechhub.com>`)
  )
}

export async function sendMail(
  options: SendMailOptions,
): Promise<{ sent: boolean; skipped?: boolean }> {
  const transporter = getSmtpTransporter()
  if (!transporter) {
    console.warn('[mail] SMTP not configured (set SMTP_USER and SMTP_PASSWORD or SMTP_PASS)')
    return { sent: false, skipped: true }
  }

  await transporter.sendMail({
    from: options.from || defaultFromAddress(),
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    replyTo: options.replyTo,
    attachments: options.attachments,
  })
  return { sent: true }
}
