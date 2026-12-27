import { NextRequest, NextResponse } from 'next/server'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { getTenantBySlug } from '@/lib/icms/tenants'
import { sendMail } from '@/lib/mail'
import { renderEmail, salutation, tenantBrand } from '@/lib/email/layout'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Public contact form — creates an inbox message for the tenant. */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      tenantSlug?: string
      name?: string
      email?: string
      phone?: string
      subject?: string
      message?: string
    }
    const tenantSlug = (body.tenantSlug || '').trim()
    const name = (body.name || '').trim()
    const email = (body.email || '').trim().toLowerCase()
    const phone = (body.phone || '').trim()
    const subject = (body.subject || '').trim()
    const message = (body.message || '').trim()

    if (!tenantSlug || !name || !email || !message) {
      return NextResponse.json(
        { error: 'Name, email, message, and tenant are required' },
        { status: 400 },
      )
    }

    const tenant = await getTenantBySlug(tenantSlug)
    if (!tenant) {
      return NextResponse.json({ error: 'Centre not found' }, { status: 404 })
    }

    if (!isPayloadEnabled() || typeof tenant.id === 'string') {
      // Showcase / offline — accept without persistence
      return NextResponse.json({ ok: true, stored: false })
    }

    const payload = await getPayloadSingleton()
    await payload.create({
      collection: 'icms-contact-messages',
      data: {
        tenant: tenant.id,
        name,
        email,
        phone,
        subject,
        message,
        status: 'new',
      },
      overrideAccess: true,
    })

    // Branded transactional emails — never block the form on SMTP problems.
    try {
      const brand = tenantBrand({ name: tenant.name, email: tenant.email, slug: tenant.slug })
      const rows: Array<[string, string]> = [
        ['Name', name],
        ['Email', email],
      ]
      if (phone) rows.push(['Phone', phone])
      if (subject) rows.push(['Subject', subject])
      if (tenant.email) {
        const notify = renderEmail({
          brand,
          preheader: `${name} sent a message via the website.`,
          title: 'New message from the website',
          blocks: [
            { type: 'details', rows },
            { type: 'callout', tone: 'info', text: message },
          ],
          footerNote: 'Internal notification. Reply to answer the sender directly.',
        })
        await sendMail({
          to: tenant.email,
          replyTo: email,
          subject: `New website message${subject ? `: ${subject}` : ` from ${name}`}`,
          text: notify.text,
          html: notify.html,
        })
      }
      const ack = renderEmail({
        brand,
        preheader: 'We received your message and will respond soon.',
        title: 'We received your message',
        greeting: salutation(name.split(/\s+/)[0]),
        blocks: [
          {
            type: 'p',
            text: `Jazakumullahu khayran for contacting ${brand.name}. A member of our team will get back to you in shaa Allah.`,
          },
          { type: 'details', rows: [['Your message', message]] },
        ],
        footerNote: 'You received this email because you submitted our contact form.',
      })
      await sendMail({
        to: email,
        replyTo: tenant.email || undefined,
        subject: `We received your message — ${brand.name}`,
        text: ack.text,
        html: ack.html,
      })
    } catch (mailErr) {
      console.error('[icms/contact] email failed', mailErr)
    }

    return NextResponse.json({ ok: true, stored: true })
  } catch (e) {
    console.error('[icms/contact POST]', e)
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to send message' },
      { status: 500 },
    )
  }
}
