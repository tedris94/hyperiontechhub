import { NextRequest, NextResponse } from 'next/server'
import { getSmtpTransporter, defaultFromAddress } from '@/lib/mail'
import { renderEmail, resolveEmailBrand } from '@/lib/email/layout'

interface ReplyData {
  submissionId: string
  to: string
  subject: string
  message: string
  replyTo?: string
}

export async function POST(request: NextRequest) {
  try {
    const body: ReplyData = await request.json()
    const { to, subject, message, replyTo } = body

    if (!to || !subject || !message) {
      return NextResponse.json(
        { error: 'Missing required fields: to, subject, and message are required' },
        { status: 400 },
      )
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(to)) {
      return NextResponse.json({ error: 'Invalid recipient email format' }, { status: 400 })
    }

    try {
      const transporter = getSmtpTransporter()
      if (!transporter) {
        return NextResponse.json(
          { error: 'Email service not configured. Please set SMTP_USER and SMTP_PASSWORD.' },
          { status: 500 },
        )
      }

      const brand = resolveEmailBrand()
      const { html, text } = renderEmail({
        brand,
        preheader: subject,
        title: subject,
        blocks: message
          .split(/\n{2,}/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
          .map((paragraph) => ({ type: 'p' as const, text: paragraph })),
        footerNote: 'You are receiving this reply to a message you sent us. Reply to this email to continue the conversation.',
      })

      await transporter.sendMail({
        from: defaultFromAddress(),
        to,
        replyTo: replyTo || brand.contactEmail,
        subject,
        html,
        text,
      })

      return NextResponse.json({ success: true, message: 'Reply sent successfully' })
    } catch (emailError) {
      const msg = emailError instanceof Error ? emailError.message : 'Unknown error'
      console.error('Email sending error:', emailError)
      return NextResponse.json({ error: `Failed to send email: ${msg}` }, { status: 500 })
    }
  } catch (error) {
    console.error('Reply error:', error)
    return NextResponse.json({ error: 'Failed to process reply' }, { status: 500 })
  }
}
