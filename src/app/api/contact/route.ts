import { NextRequest, NextResponse } from 'next/server'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { sendMail } from '@/lib/mail'
import { hyperionBrand, renderEmail, salutation } from '@/lib/email/layout'
import {
  allowContactRequest,
  clientIpFromRequest,
  isAllowedContactService,
  isTooFastSubmission,
  looksLikeBotName,
} from '@/lib/contactFormGuard'

interface ContactFormData {
  name: string
  email: string
  phone?: string
  service: string
  message: string
  /** Honeypot — must stay empty. */
  website?: string
  /** Client form mount timestamp (ms). */
  formStartedAt?: number
}

function softSuccess() {
  return NextResponse.json({
    success: true,
    message: 'Contact form submitted successfully',
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ContactFormData
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim() : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
    const service = typeof body.service === 'string' ? body.service.trim() : ''
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    const honeypot = typeof body.website === 'string' ? body.website.trim() : ''

    // Bots that fill hidden fields — pretend success so they stop retrying.
    if (honeypot) return softSuccess()
    if (isTooFastSubmission(body.formStartedAt)) return softSuccess()
    if (looksLikeBotName(name)) return softSuccess()

    const ip = clientIpFromRequest(request)
    if (!allowContactRequest(ip)) {
      return NextResponse.json(
        { error: 'Too many submissions. Please try again in a minute.' },
        { status: 429 },
      )
    }

    if (!name || !email || !service || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (name.length < 2 || name.length > 120) {
      return NextResponse.json({ error: 'Invalid name' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    if (!isAllowedContactService(service)) {
      return NextResponse.json({ error: 'Invalid service selection' }, { status: 400 })
    }

    if (message.length < 10 || message.length > 500) {
      return NextResponse.json({ error: 'Message must be 10–500 characters' }, { status: 400 })
    }

    let inserted: { id: string | number; createdAt?: string } | null = null

    if (isPayloadEnabled()) {
      const payload = await getPayloadSingleton()
      const doc = await payload.create({
        collection: 'contact-submissions',
        data: {
          name,
          email,
          phone: phone || undefined,
          service,
          message,
          status: 'new',
          read: false,
        },
        overrideAccess: true,
      })
      inserted = { id: doc.id, createdAt: doc.createdAt }
    }

    try {
      const brand = hyperionBrand('general')
      const notify = renderEmail({
        brand,
        preheader: `${name} sent a message about ${service}.`,
        title: 'New contact form submission',
        blocks: [
          {
            type: 'details',
            rows: [
              ['Name', name],
              ['Email', email],
              ['Phone', phone || 'Not provided'],
              ['Service', service],
            ],
          },
          { type: 'callout', tone: 'info', text: message },
        ],
        footerNote: 'Internal notification from the website contact form. Reply to answer the sender directly.',
      })
      await sendMail({
        to: brand.contactEmail,
        replyTo: email,
        subject: `New contact form submission: ${service}`,
        text: notify.text,
        html: notify.html,
      })

      const ack = renderEmail({
        brand,
        preheader: 'We received your message and will be in touch shortly.',
        title: 'Thanks for reaching out',
        greeting: salutation(name.split(/\s+/)[0]),
        blocks: [
          {
            type: 'p',
            text: `We have received your enquiry about ${service} and a member of our team will respond within one to two business days.`,
          },
          { type: 'details', rows: [['Your message', message]] },
          { type: 'button', label: 'Visit our website', url: brand.siteUrl },
        ],
        footerNote: 'You received this email because you submitted our contact form.',
      })
      await sendMail({
        to: email,
        replyTo: brand.contactEmail,
        subject: 'We received your message',
        text: ack.text,
        html: ack.html,
      })
    } catch (emailError) {
      console.error('Email error:', emailError)
    }

    return NextResponse.json({
      success: true,
      message: 'Contact form submitted successfully',
      submission: inserted,
    })
  } catch (error) {
    console.error('Contact form error:', error)
    return NextResponse.json({ error: 'Failed to process contact form submission' }, { status: 500 })
  }
}
