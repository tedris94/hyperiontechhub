import { sendMail } from '@/lib/mail'
import { emailSiteUrl, hyperionBrand, renderEmail, type EmailBlock } from '@/lib/email/layout'
import { formatNgn } from '@/lib/idstudio/pricing'

function idStudioUrl(path: string) {
  return `${emailSiteUrl()}${path}`
}

async function deliver(to: string, subject: string, title: string, greeting: string, blocks: EmailBlock[]) {
  const rendered = renderEmail({
    brand: hyperionBrand(),
    preheader: title,
    title,
    greeting,
    blocks,
    footerNote: 'This message was sent by Hyperion ID Studio.',
  })
  try {
    return await sendMail({ to, subject, text: rendered.text, html: rendered.html })
  } catch (error) {
    console.error('[idstudio/mail]', error)
    return { sent: false, skipped: false }
  }
}

export async function sendWelcomeEmail(input: { to: string; name: string }) {
  return deliver(
    input.to,
    'Welcome to Hyperion ID Studio',
    'Your account is ready',
    `Hello ${input.name},`,
    [
      { type: 'p', text: 'Your Hyperion ID Studio account has been created. Next, name your organization so we can open your workspace, starter template, and trial plan.' },
      { type: 'button', label: 'Finish workspace setup', url: idStudioUrl('/idstudio/onboarding') },
      { type: 'note', text: 'Registration is free. You can issue cards on the Starter trial, then upgrade from Billing when you are ready.' },
    ],
  )
}

export async function sendWorkspaceReadyEmail(input: { to: string; name: string; organizationName: string }) {
  return deliver(
    input.to,
    `${input.organizationName} is ready on Hyperion ID Studio`,
    'Your workspace is open',
    `Hello ${input.name},`,
    [
      { type: 'p', text: `${input.organizationName} is set up with a starter ID template and a trial Starter plan. Add people, design the card, generate, and download PNG or PDF files.` },
      { type: 'button', label: 'Open dashboard', url: idStudioUrl('/idstudio/app') },
      {
        type: 'details',
        rows: [
          ['Organization', input.organizationName],
          ['Plan', 'Starter trial'],
          ['Dashboard', idStudioUrl('/idstudio/app')],
        ],
      },
    ],
  )
}

export async function sendPaymentReceiptEmail(input: {
  to: string
  name: string
  organizationName: string
  planName: string
  interval: 'monthly' | 'yearly'
  amountNgn: number
  reference: string
  periodEnd: string
}) {
  return deliver(
    input.to,
    `Receipt for ${input.planName} — Hyperion ID Studio`,
    'Payment received',
    `Hello ${input.name},`,
    [
      { type: 'p', text: `We received your Paystack payment for ${input.organizationName}. The ${input.planName} plan is now active.` },
      {
        type: 'details',
        rows: [
          ['Plan', input.planName],
          ['Billing', input.interval === 'yearly' ? 'Yearly' : 'Monthly'],
          ['Amount', formatNgn(input.amountNgn)],
          ['Reference', input.reference],
          ['Current period ends', input.periodEnd],
        ],
      },
      { type: 'button', label: 'View billing', url: idStudioUrl('/idstudio/app/billing') },
      { type: 'callout', tone: 'success', text: 'You can keep creating cards from your existing workspace. The new employee limit applies immediately.' },
    ],
  )
}

export async function sendPaymentFailedEmail(input: { to: string; name: string; planName: string; reference: string }) {
  return deliver(
    input.to,
    'Hyperion ID Studio payment was not completed',
    'Payment not completed',
    `Hello ${input.name},`,
    [
      { type: 'p', text: `The Paystack checkout for ${input.planName} did not complete. Your workspace and current plan are unchanged.` },
      { type: 'details', rows: [['Reference', input.reference]] },
      { type: 'button', label: 'Try billing again', url: idStudioUrl('/idstudio/app/billing') },
    ],
  )
}
