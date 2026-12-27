import { careersContactEmail, siteBaseUrl } from '@/lib/applicationRef'
import { defaultFromAddress, sendMail } from '@/lib/mail'
import { hyperionBrand, renderEmail, salutation } from '@/lib/email/layout'

function firstName(fullName: string) {
  return fullName.split(/\s+/)[0] || fullName
}

const brand = () => hyperionBrand('hr')

export async function notifyMissingClockOut(payload: {
  to: string
  fullName: string
  workDate: string
}) {
  const first = firstName(payload.fullName)
  const day = new Date(payload.workDate).toLocaleDateString()
  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `No clock-out was recorded for ${day}.`,
    title: 'Missing clock-out',
    greeting: salutation(first),
    blocks: [
      { type: 'p', text: 'Our records show you clocked in but did not clock out.' },
      { type: 'details', rows: [['Date', day]] },
      { type: 'p', text: 'Please contact HR if this needs a manual correction.' },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Automated attendance reminder from People & HR.',
  })
  return sendMail({
    to: payload.to,
    from: defaultFromAddress(true),
    replyTo: careersContactEmail(),
    subject: `Missing clock-out — ${day}`,
    text,
    html,
  })
}

export async function notifyReviewSubmitted(payload: {
  to: string
  fullName: string
  periodLabel: string
  overallRating: number
  reviewerName: string
}) {
  const first = firstName(payload.fullName)
  const url = `${siteBaseUrl()}/dashboard/hr/reviews`
  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `${payload.reviewerName} submitted your ${payload.periodLabel} review.`,
    title: 'Your performance review is ready',
    greeting: salutation(first),
    blocks: [
      { type: 'p', text: `${payload.reviewerName} has submitted your performance review.` },
      {
        type: 'details',
        rows: [
          ['Period', payload.periodLabel],
          ['Reviewer', payload.reviewerName],
          ['Overall rating', `${payload.overallRating} / 5`],
        ],
      },
      { type: 'button', label: 'Open reviews', url },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Automated notification from People & HR.',
  })
  return sendMail({
    to: payload.to,
    from: defaultFromAddress(true),
    replyTo: careersContactEmail(),
    subject: `Performance review ready — ${payload.periodLabel}`,
    text,
    html,
  })
}

export async function notifyPayslipReady(payload: {
  to: string
  fullName: string
  periodLabel: string
  netPay: number
  currency: string
}) {
  const first = firstName(payload.fullName)
  const amount = `${payload.currency} ${payload.netPay.toLocaleString()}`
  const { html, text } = renderEmail({
    brand: brand(),
    preheader: `Your payslip for ${payload.periodLabel} is ready.`,
    title: 'Payslip ready',
    greeting: salutation(first),
    blocks: [
      { type: 'p', text: 'Your payslip has been generated and is available from HR.' },
      {
        type: 'details',
        rows: [
          ['Period', payload.periodLabel],
          ['Net pay', amount],
        ],
      },
    ],
    contactEmail: careersContactEmail(),
    footerNote: 'Payslips are confidential. Contact HR with any questions.',
  })
  return sendMail({
    to: payload.to,
    from: defaultFromAddress(true),
    replyTo: careersContactEmail(),
    subject: `Payslip ready — ${payload.periodLabel}`,
    text,
    html,
  })
}
