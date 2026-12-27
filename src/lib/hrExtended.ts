export type AttendanceStatus = 'open' | 'closed' | 'missing_clock_out' | 'manual'
export type ReviewStatus = 'draft' | 'submitted' | 'acknowledged'
export type PayrollStatus = 'draft' | 'finalized' | 'paid'

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  open: 'Clocked in',
  closed: 'Closed',
  missing_clock_out: 'Missing clock-out',
  manual: 'Manual',
}

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  acknowledged: 'Acknowledged',
}

export const PAYROLL_STATUS_LABELS: Record<PayrollStatus, string> = {
  draft: 'Draft',
  finalized: 'Finalized',
  paid: 'Paid',
}

export function minutesBetween(startIso: string, endIso: string): number {
  const start = new Date(startIso).getTime()
  const end = new Date(endIso).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0
  return Math.round((end - start) / 60000)
}

export function workDateKey(d = new Date()): string {
  return d.toISOString().slice(0, 10)
}

export function toAttendanceResponse(doc: {
  id: number | string
  employee?:
    | { id?: number | string; fullName?: string; email?: string; department?: string }
    | number
    | null
  workDate: string
  clockIn: string
  clockOut?: string | null
  status?: AttendanceStatus | null
  source?: 'clock' | 'manual' | null
  notes?: string | null
  totalMinutes?: number | null
  createdAt: string
  updatedAt?: string
}) {
  const employee =
    doc.employee && typeof doc.employee === 'object'
      ? {
          id: doc.employee.id,
          fullName: doc.employee.fullName ?? '',
          email: doc.employee.email ?? '',
          department: doc.employee.department ?? '',
        }
      : doc.employee
        ? { id: doc.employee, fullName: '', email: '', department: '' }
        : null

  return {
    id: doc.id,
    employee,
    workDate: doc.workDate,
    clockIn: doc.clockIn,
    clockOut: doc.clockOut ?? null,
    status: (doc.status ?? 'open') as AttendanceStatus,
    source: (doc.source ?? 'clock') as 'clock' | 'manual',
    notes: doc.notes ?? '',
    totalMinutes: doc.totalMinutes ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? doc.createdAt,
  }
}

export function toReviewResponse(doc: {
  id: number | string
  employee?:
    | { id?: number | string; fullName?: string; email?: string; department?: string }
    | number
    | null
  reviewerName: string
  periodLabel: string
  periodStart: string
  periodEnd: string
  overallRating: number
  strengths?: string | null
  improvements?: string | null
  goals?: string | null
  status?: ReviewStatus | null
  submittedAt?: string | null
  acknowledgedAt?: string | null
  createdAt: string
  updatedAt?: string
}) {
  const employee =
    doc.employee && typeof doc.employee === 'object'
      ? {
          id: doc.employee.id,
          fullName: doc.employee.fullName ?? '',
          email: doc.employee.email ?? '',
          department: doc.employee.department ?? '',
        }
      : doc.employee
        ? { id: doc.employee, fullName: '', email: '', department: '' }
        : null

  return {
    id: doc.id,
    employee,
    reviewerName: doc.reviewerName,
    periodLabel: doc.periodLabel,
    periodStart: doc.periodStart,
    periodEnd: doc.periodEnd,
    overallRating: doc.overallRating,
    strengths: doc.strengths ?? '',
    improvements: doc.improvements ?? '',
    goals: doc.goals ?? '',
    status: (doc.status ?? 'draft') as ReviewStatus,
    submittedAt: doc.submittedAt ?? null,
    acknowledgedAt: doc.acknowledgedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? doc.createdAt,
  }
}

export function toPayrollRunResponse(doc: {
  id: number | string
  label: string
  periodStart: string
  periodEnd: string
  status?: PayrollStatus | null
  currency?: string | null
  notes?: string | null
  finalizedAt?: string | null
  paidAt?: string | null
  createdAt: string
  updatedAt?: string
}) {
  return {
    id: doc.id,
    label: doc.label,
    periodStart: doc.periodStart,
    periodEnd: doc.periodEnd,
    status: (doc.status ?? 'draft') as PayrollStatus,
    currency: doc.currency ?? 'NGN',
    notes: doc.notes ?? '',
    finalizedAt: doc.finalizedAt ?? null,
    paidAt: doc.paidAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? doc.createdAt,
  }
}

export function toPayslipResponse(doc: {
  id: number | string
  payrollRun?: { id?: number | string; label?: string } | number | null
  employee?:
    | { id?: number | string; fullName?: string; email?: string; department?: string }
    | number
    | null
  baseSalary: number
  allowances?: number | null
  deductions?: number | null
  overtimeHours?: number | null
  overtimePay?: number | null
  attendanceDays?: number | null
  grossPay: number
  netPay: number
  currency?: string | null
  status?: PayrollStatus | null
  notes?: string | null
  createdAt: string
  updatedAt?: string
}) {
  const employee =
    doc.employee && typeof doc.employee === 'object'
      ? {
          id: doc.employee.id,
          fullName: doc.employee.fullName ?? '',
          email: doc.employee.email ?? '',
          department: doc.employee.department ?? '',
        }
      : doc.employee
        ? { id: doc.employee, fullName: '', email: '', department: '' }
        : null

  const payrollRun =
    doc.payrollRun && typeof doc.payrollRun === 'object'
      ? { id: doc.payrollRun.id, label: doc.payrollRun.label ?? '' }
      : doc.payrollRun
        ? { id: doc.payrollRun, label: '' }
        : null

  return {
    id: doc.id,
    payrollRun,
    employee,
    baseSalary: doc.baseSalary,
    allowances: doc.allowances ?? 0,
    deductions: doc.deductions ?? 0,
    overtimeHours: doc.overtimeHours ?? 0,
    overtimePay: doc.overtimePay ?? 0,
    attendanceDays: doc.attendanceDays ?? 0,
    grossPay: doc.grossPay,
    netPay: doc.netPay,
    currency: doc.currency ?? 'NGN',
    status: (doc.status ?? 'draft') as PayrollStatus,
    notes: doc.notes ?? '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? doc.createdAt,
  }
}

/** Rough monthly overtime: hours beyond 8h/day on closed attendance, paid at hourlyRate or base/160. */
export function computePayslipAmounts(input: {
  baseSalary: number
  allowances?: number
  deductions?: number
  overtimeHours?: number
  hourlyRate?: number | null
}) {
  const base = Number(input.baseSalary) || 0
  const allowances = Number(input.allowances) || 0
  const deductions = Number(input.deductions) || 0
  const overtimeHours = Number(input.overtimeHours) || 0
  const rate =
    input.hourlyRate && input.hourlyRate > 0 ? input.hourlyRate : base > 0 ? base / 160 : 0
  const overtimePay = Math.round(overtimeHours * rate)
  const grossPay = Math.round(base + allowances + overtimePay)
  const netPay = Math.round(grossPay - deductions)
  return { overtimePay, grossPay, netPay: Math.max(0, netPay) }
}
