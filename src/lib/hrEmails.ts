import {
  LEAVE_STATUS_LABELS,
  LEAVE_TYPE_LABELS,
  type LeaveStatus,
  type LeaveType,
} from '@/lib/hr'
import { careersContactEmail, hrNotifyEmails, siteBaseUrl } from '@/lib/applicationRef'
import { defaultFromAddress, sendMail } from '@/lib/mail'
import { hyperionBrand, renderEmail, salutation } from '@/lib/email/layout'

function firstName(fullName: string) {
  return fullName.split(/\s+/)[0] || fullName
}

const brand = () => hyperionBrand('hr')

export async function notifyEmployeeWelcome(payload: {
  to: string
  fullName: string
  jobTitle: string
  department: string
  employeeCode: string
  startDate: string
}) {
  const first = firstName(payload.fullName)
  const subject = `Welcome to Hyperion — ${payload.jobTitle}`
  const start = new Date(payload.startDate).toLocaleDateString()

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: 'Your employee record is ready and onboarding has started.',
    title: 'Welcome aboard',
    greeting: salutation(first),
    blocks: [
      {
        type: 'p',
        text: 'Welcome to Hyperion Tech Hub. Your employee record is ready and onboarding has started.',
      },
      {
        type: 'details',
        rows: [
          ['Role', payload.jobTitle],
          ['Department', payload.department],
          ['Employee code', payload.employeeCode],
          ['Start date', start],
        ],
      },
      {
        type: 'p',
        text: 'Your onboarding checklist will be shared by HR. Please complete each item by its due date.',
      },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Automated message from People & HR.',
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

export async function notifyHrOfNewHire(payload: {
  fullName: string
  email: string
  jobTitle: string
  department: string
  employeeCode: string
}) {
  const recipients = hrNotifyEmails()
  const url = `${siteBaseUrl()}/dashboard/hr/employees`
  const subject = `New hire — ${payload.fullName} (${payload.employeeCode})`

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `${payload.fullName} was added as ${payload.jobTitle}.`,
    title: 'New employee added',
    blocks: [
      { type: 'p', text: 'A new employee record was created.' },
      {
        type: 'details',
        rows: [
          ['Name', payload.fullName],
          ['Email', payload.email],
          ['Role', payload.jobTitle],
          ['Department', payload.department],
          ['Code', payload.employeeCode],
        ],
      },
      { type: 'button', label: 'Open employees', url },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Internal notification for the HR team.',
  })

  return sendMail({
    to: recipients,
    from: defaultFromAddress(true),
    subject,
    text,
    html,
  })
}

export async function notifyLeaveSubmitted(payload: {
  to: string
  fullName: string
  leaveType: LeaveType
  startDate: string
  endDate: string
  reason?: string
}) {
  const first = firstName(payload.fullName)
  const typeLabel = LEAVE_TYPE_LABELS[payload.leaveType]
  const start = new Date(payload.startDate).toLocaleDateString()
  const end = new Date(payload.endDate).toLocaleDateString()
  const subject = `Leave request received — ${typeLabel}`

  const rows: Array<[string, string]> = [
    ['Type', typeLabel],
    ['From', start],
    ['To', end],
  ]
  if (payload.reason) rows.push(['Reason', payload.reason])

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `We received your ${typeLabel} request.`,
    title: 'Leave request received',
    greeting: salutation(first),
    blocks: [
      { type: 'p', text: 'We received your leave request. HR will review it and email you when a decision is made.' },
      { type: 'details', rows },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Automated message from People & HR.',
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

export async function notifyHrOfLeaveRequest(payload: {
  fullName: string
  email: string
  leaveType: LeaveType
  startDate: string
  endDate: string
  reason?: string
}) {
  const recipients = hrNotifyEmails()
  const url = `${siteBaseUrl()}/dashboard/hr/leave`
  const typeLabel = LEAVE_TYPE_LABELS[payload.leaveType]
  const start = new Date(payload.startDate).toLocaleDateString()
  const end = new Date(payload.endDate).toLocaleDateString()
  const subject = `Leave request — ${payload.fullName} (${typeLabel})`

  const rows: Array<[string, string]> = [
    ['Employee', `${payload.fullName} <${payload.email}>`],
    ['Type', typeLabel],
    ['Dates', `${start} – ${end}`],
  ]
  if (payload.reason) rows.push(['Reason', payload.reason])

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `${payload.fullName} requested ${typeLabel}.`,
    title: 'New leave request',
    blocks: [
      { type: 'p', text: 'An employee submitted a leave request that needs review.' },
      { type: 'details', rows },
      { type: 'button', label: 'Review leave', url },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Internal notification for the HR team.',
  })

  return sendMail({
    to: recipients,
    from: defaultFromAddress(true),
    replyTo: payload.email,
    subject,
    text,
    html,
  })
}

export async function notifyLeaveDecision(payload: {
  to: string
  fullName: string
  leaveType: LeaveType
  startDate: string
  endDate: string
  status: Extract<LeaveStatus, 'approved' | 'rejected'>
  decisionNote?: string
}) {
  const first = firstName(payload.fullName)
  const typeLabel = LEAVE_TYPE_LABELS[payload.leaveType]
  const statusLabel = LEAVE_STATUS_LABELS[payload.status]
  const start = new Date(payload.startDate).toLocaleDateString()
  const end = new Date(payload.endDate).toLocaleDateString()
  const subject = `Leave ${statusLabel.toLowerCase()} — ${typeLabel}`

  const rows: Array<[string, string]> = [
    ['Type', typeLabel],
    ['Dates', `${start} – ${end}`],
    ['Decision', statusLabel],
  ]
  if (payload.decisionNote) rows.push(['Note', payload.decisionNote])

  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `Your ${typeLabel} request was ${statusLabel.toLowerCase()}.`,
    title: `Leave ${statusLabel.toLowerCase()}`,
    greeting: salutation(first),
    blocks: [
      {
        type: 'callout',
        tone: payload.status === 'approved' ? 'success' : 'warn',
        text: `Your ${typeLabel} request has been ${statusLabel.toLowerCase()}.`,
      },
      { type: 'details', rows },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Automated message from People & HR.',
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
