import { NextRequest, NextResponse } from 'next/server'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { sendMail } from '@/lib/mail'
import { hyperionBrand, renderEmail, salutation } from '@/lib/email/layout'

interface ConsultationFormData {
  name: string
  email: string
  phone: string
  company?: string
  service: string
  preferredDate: string
  preferredTime: string
  message: string
}

export async function POST(request: NextRequest) {
  try {
    const body: ConsultationFormData = await request.json()
    const { name, email, phone, company, service, preferredDate, preferredTime, message } = body

    if (!name || !email || !phone || !service || !preferredDate || !preferredTime || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    let inserted: { id: string | number } | null = null

    if (isPayloadEnabled()) {
      const payload = await getPayloadSingleton()
      const doc = await payload.create({
        collection: 'consultations',
        data: {
          name,
          email,
          phone,
          company: company || undefined,
          service,
          preferredDate,
          preferredTime,
          message,
          status: 'pending',
          read: false,
        },
        overrideAccess: true,
      })
      inserted = { id: doc.id }
    }

    try {
      const brand = hyperionBrand('general')
      const rows: Array<[string, string]> = [
        ['Name', name],
        ['Email', email],
        ['Phone', phone],
      ]
      if (company) rows.push(['Company', company])
      rows.push(['Service', service], ['Preferred slot', `${preferredDate} at ${preferredTime}`])

      const notify = renderEmail({
        brand,
        preheader: `${name} requested a consultation for ${service}.`,
        title: 'New consultation request',
        blocks: [
          { type: 'details', rows },
          { type: 'callout', tone: 'info', text: message },
        ],
        footerNote: 'Internal notification from the consultation form. Reply to answer the sender directly.',
      })
      await sendMail({
        to: brand.contactEmail,
        replyTo: email,
        subject: `New consultation request: ${service}`,
        text: notify.text,
        html: notify.html,
      })

      const ack = renderEmail({
        brand,
        preheader: 'Your consultation request is in. We will confirm your slot shortly.',
        title: 'Consultation request received',
        greeting: salutation(name.split(/\s+/)[0]),
        blocks: [
          {
            type: 'p',
            text: 'Thank you for booking a consultation. Our team will review your request and confirm your slot by email or phone.',
          },
          {
            type: 'details',
            rows: [
              ['Service', service],
              ['Preferred slot', `${preferredDate} at ${preferredTime}`],
            ],
          },
          { type: 'button', label: 'Visit our website', url: brand.siteUrl },
        ],
        footerNote: 'You received this email because you requested a consultation.',
      })
      await sendMail({
        to: email,
        replyTo: brand.contactEmail,
        subject: 'We received your consultation request',
        text: ack.text,
        html: ack.html,
      })
    } catch (emailError) {
      console.error('Consultation email error:', emailError)
    }

    return NextResponse.json({ success: true, consultation: inserted })
  } catch (error) {
    console.error('Consultation error:', error)
    return NextResponse.json({ error: 'Failed to process consultation request' }, { status: 500 })
  }
}
