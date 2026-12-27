import {
  APPLICATION_STATUS_LABELS,
  careersContactEmail,
  hrNotifyEmails,
  siteBaseUrl,
  type ApplicationStatus,
} from '@/lib/applicationRef'
import { defaultFromAddress, sendMail } from '@/lib/mail'
import { hyperionBrand, renderEmail, salutation } from '@/lib/email/layout'

type ApplicationEmailPayload = {
  to: string
  applicantName: string
  jobTitle: string
  applicationRef: string
}

function firstNameFrom(fullName: string) {
  return fullName.split(/\s+/)[0] || fullName
}

const brand = () => hyperionBrand('careers')

const STATUS_COPY: Record<
  Exclude<ApplicationStatus, 'pending'>,
  { title: string; intro: string; tone: 'info' | 'success' | 'warn'; preheader: string }
> = {
  shortlisted: {
    title: 'You’ve been shortlisted',
    intro:
      'Great news — your application has been shortlisted. Our team will be in touch about next steps.',
    tone: 'success',
    preheader: 'Your application has moved forward.',
  },
  interview: {
    title: 'Interview invitation',
    intro:
      'We would like to invite you to an interview for this role. Please watch for a follow-up with scheduling details, or reply to this email if you have availability preferences.',
    tone: 'info',
    preheader: 'We would like to speak with you.',
  },
  offer: {
    title: 'Offer update',
    intro:
      'Congratulations — we are extending an offer for this role. A member of our team will follow up with the full offer details.',
    tone: 'success',
    preheader: 'Congratulations — we have an update on your application.',
  },
  rejected: {
    title: 'Application update',
    intro:
      'Thank you for your interest in Hyperion Tech Hub. After careful review, we will not be moving forward with your application at this time. We appreciate the time you invested and wish you every success.',
    tone: 'info',
    preheader: 'An update on your application.',
  },
}

export async function notifyApplicantApplicationReceived(payload: ApplicationEmailPayload) {
  const first = firstNameFrom(payload.applicantName)
  const careersUrl = `${siteBaseUrl()}/careers`
  const subject = `Application received — ${payload.jobTitle} (${payload.applicationRef})`

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `We received your application for ${payload.jobTitle}.`,
    title: 'Application received',
    greeting: salutation(first),
    blocks: [
      { type: 'p', text: `Thank you for applying for ${payload.jobTitle}. We have received your application and will review it shortly.` },
      {
        type: 'details',
        rows: [
          ['Role', payload.jobTitle],
          ['Reference', payload.applicationRef],
        ],
      },
      { type: 'p', text: 'Please keep your reference number for any follow-up questions.' },
      { type: 'button', label: 'View open roles', url: careersUrl },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'You received this email because you submitted a job application.',
  })

  return sendMail({
    to: payload.to,
    from: defaultFromAddress(true),
    replyTo: careersContactEmail(),
    subject,
    text,
    html,
  })
}

export async function notifyHrOfNewApplication(
  payload: ApplicationEmailPayload & { applicantEmail: string; phone?: string },
) {
  const recipients = hrNotifyEmails()
  if (!recipients.length) return { sent: false, skipped: true }

  const adminUrl = `${siteBaseUrl()}/dashboard/applications`
  const subject = `New application — ${payload.jobTitle} (${payload.applicationRef})`
  const rows: Array<[string, string]> = [
    ['Role', payload.jobTitle],
    ['Reference', payload.applicationRef],
    ['Applicant', payload.applicantName],
    ['Email', payload.applicantEmail],
  ]
  if (payload.phone) rows.push(['Phone', payload.phone])

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `${payload.applicantName} applied for ${payload.jobTitle}.`,
    title: 'New application received',
    blocks: [
      { type: 'p', text: 'A new job application was submitted through the careers page.' },
      { type: 'details', rows },
      { type: 'button', label: 'Review in dashboard', url: adminUrl },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Internal notification for the hiring team.',
  })

  return sendMail({
    to: recipients,
    from: defaultFromAddress(true),
    replyTo: payload.applicantEmail,
    subject,
    text,
    html,
  })
}

export async function notifyApplicantOfApplicationStatus(
  payload: ApplicationEmailPayload & { status: ApplicationStatus },
) {
  if (payload.status === 'pending') {
    return notifyApplicantApplicationReceived(payload)
  }

  const copy = STATUS_COPY[payload.status]
  const statusLabel = APPLICATION_STATUS_LABELS[payload.status]
  const first = firstNameFrom(payload.applicantName)
  const careersUrl = `${siteBaseUrl()}/careers`
  const subject = `Application update — ${payload.jobTitle} (${payload.applicationRef})`

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: copy.preheader,
    title: copy.title,
    greeting: salutation(first),
    blocks: [
      { type: 'callout', tone: copy.tone, text: copy.intro },
      {
        type: 'details',
        rows: [
          ['Role', payload.jobTitle],
          ['Reference', payload.applicationRef],
          ['Status', statusLabel],
        ],
      },
      { type: 'button', label: 'View careers', url: careersUrl },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'You received this email because you applied for a role with us.',
  })

  return sendMail({
    to: payload.to,
    from: defaultFromAddress(true),
    replyTo: careersContactEmail(),
    subject,
    text,
    html,
  })
}
