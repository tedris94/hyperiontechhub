/** Human-readable reference shown to applicants (e.g. HY-APP-2026-00042). */
export function formatApplicationRef(id: number | string): string {
  const year = new Date().getFullYear()
  const num = String(id).padStart(5, '0')
  return `HY-APP-${year}-${num}`
}

export function careersContactEmail(): string {
  return (
    process.env.CAREERS_REPLY_EMAIL?.trim() ||
    process.env.HR_NOTIFY_EMAIL?.trim()?.split(/[,;]/)[0]?.trim() ||
    'careers@hyperiontechhub.com'
  )
}

export function hrNotifyEmails(): string[] {
  const raw = process.env.HR_NOTIFY_EMAIL?.trim()
  if (!raw) return [careersContactEmail()]
  return raw
    .split(/[,;]/)
    .map((e) => e.trim())
    .filter(Boolean)
}

export function siteBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.PAYLOAD_PUBLIC_SERVER_URL?.trim() ||
    'https://www.hyperiontechhub.com'
  ).replace(/\/$/, '')
}

export type ApplicationStatus =
  | 'pending'
  | 'shortlisted'
  | 'interview'
  | 'offer'
  | 'rejected'

/** Legacy DB value remapped to `offer`. */
export type LegacyApplicationStatus = ApplicationStatus | 'approved'

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'pending',
  'shortlisted',
  'interview',
  'offer',
  'rejected',
]

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Under review',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offer: 'Offer extended',
  rejected: 'Not successful',
}

export function normalizeApplicationStatus(
  status: string | null | undefined,
): ApplicationStatus {
  if (status === 'approved') return 'offer'
  if (status && APPLICATION_STATUSES.includes(status as ApplicationStatus)) {
    return status as ApplicationStatus
  }
  return 'pending'
}

export function isApplicationStatus(value: string): value is ApplicationStatus {
  return APPLICATION_STATUSES.includes(value as ApplicationStatus)
}
