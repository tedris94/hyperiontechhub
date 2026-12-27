import { sendMail } from '@/lib/mail'

export type SchoolIntegrations = {
  name?: string
  emailer?: {
    fromName?: string | null
    fromEmail?: string | null
    subject?: string | null
    bodyTemplate?: string | null
    brevoApiKey?: string | null
    useSmtp?: boolean | null
  } | null
  whatsapp?: {
    enabled?: boolean | null
    accessToken?: string | null
    phoneNumberId?: string | null
    messageTemplate?: string | null
  } | null
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => vars[key] || '')
}

export async function sendResultEmail(opts: {
  school: SchoolIntegrations
  to: string
  studentName: string
  exam: string
  year: string
  pdf?: Uint8Array
}): Promise<{ sent: boolean; detail: string }> {
  const subject =
    opts.school.emailer?.subject ||
    `${opts.school.name || 'School'} result · ${opts.exam} ${opts.year}`
  const body =
    opts.school.emailer?.bodyTemplate ||
    'Dear parent,\n\nPlease find the {{exam}} {{year}} result for {{student}}.\n'
  const text = fillTemplate(body, {
    student: opts.studentName,
    exam: opts.exam,
    year: opts.year,
    school: opts.school.name || '',
  })
  const fromName = opts.school.emailer?.fromName || opts.school.name || 'EduSuite'
  const fromEmail = opts.school.emailer?.fromEmail
  const brevoKey = opts.school.emailer?.brevoApiKey?.trim()

  if (brevoKey) {
    const payload: Record<string, unknown> = {
      sender: { name: fromName, email: fromEmail || 'noreply@hyperiontechhub.com' },
      to: [{ email: opts.to }],
      subject,
      textContent: text,
    }
    if (opts.pdf) {
      payload.attachment = [
        {
          name: `${opts.studentName.replace(/\s+/g, '-')}-result.pdf`,
          content: Buffer.from(opts.pdf).toString('base64'),
        },
      ]
    }
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': brevoKey,
      },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const detail = await res.text()
      return { sent: false, detail: `Brevo ${res.status}: ${detail.slice(0, 200)}` }
    }
    return { sent: true, detail: 'Sent with Brevo' }
  }

  const mail = await sendMail({
    to: opts.to,
    subject,
    text,
    from: fromEmail ? `"${fromName}" <${fromEmail}>` : undefined,
    attachments: opts.pdf
      ? [
          {
            filename: `${opts.studentName.replace(/\s+/g, '-')}-result.pdf`,
            content: Buffer.from(opts.pdf),
            contentType: 'application/pdf',
          },
        ]
      : undefined,
  })
  if (mail.skipped) return { sent: false, detail: 'SMTP is not configured and no Brevo key is set.' }
  return { sent: mail.sent, detail: mail.sent ? 'Sent with SMTP' : 'SMTP send failed' }
}

export async function sendResultWhatsApp(opts: {
  school: SchoolIntegrations
  to: string
  studentName: string
  exam: string
  year: string
}): Promise<{ sent: boolean; detail: string }> {
  const wa = opts.school.whatsapp
  if (!wa?.enabled || !wa.accessToken || !wa.phoneNumberId) {
    return { sent: false, detail: 'WhatsApp is not configured for this school.' }
  }
  const template =
    wa.messageTemplate ||
    'Result for {{student}} · {{exam}} {{year}} is ready. Please check EduSuite or your email.'
  const body = fillTemplate(template, {
    student: opts.studentName,
    exam: opts.exam,
    year: opts.year,
    school: opts.school.name || '',
  })
  const phone = opts.to.replace(/[^\d]/g, '')
  const res = await fetch(`https://graph.facebook.com/v19.0/${wa.phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${wa.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      type: 'text',
      text: { body },
    }),
  })
  if (!res.ok) {
    const detail = await res.text()
    return { sent: false, detail: `WhatsApp ${res.status}: ${detail.slice(0, 200)}` }
  }
  return { sent: true, detail: 'WhatsApp sent' }
}
